package cat.liceu.drawings.service;

import cat.liceu.drawings.dto.DrawingShareDTO;
import cat.liceu.drawings.exception.DrawingConflictException;
import cat.liceu.drawings.exception.DrawingException;
import cat.liceu.drawings.models.Drawing;
import cat.liceu.drawings.models.DrawingLimits;
import cat.liceu.drawings.models.GeometricFigure;
import cat.liceu.drawings.models.GeometricFigure.Point;
import cat.liceu.drawings.models.SharePermission;
import cat.liceu.drawings.repo.DrawingRepo;
import cat.liceu.drawings.repo.DrawingShareRepo;
import cat.liceu.drawings.repo.FigureRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Pattern;

@Service
public class DrawingService {

    private static final int DEFAULT_NAME_LIMIT = 1_000;
    private static final int FIRST_VERSION = 1;
    private static final Pattern COLOR_PATTERN = Pattern.compile(DrawingLimits.COLOR_PATTERN);

    private final DrawingRepo drawingRepo;
    private final DrawingShareRepo drawingShareRepo;
    private final FigureRepo figureRepo;
    private final DrawingAccessService accessService;

    public DrawingService(DrawingRepo drawingRepo, DrawingShareRepo drawingShareRepo,
                          FigureRepo figureRepo, DrawingAccessService accessService) {
        this.drawingRepo = drawingRepo;
        this.drawingShareRepo = drawingShareRepo;
        this.figureRepo = figureRepo;
        this.accessService = accessService;
    }

    @Transactional
    public Drawing saveDrawing(String id, String name, String username, List<GeometricFigure> figures,
                               int width, int height) {
        return saveDrawing(id, name, username, figures, width, height, null);
    }

    @Transactional
    public Drawing saveDrawing(String id, String name, String username, List<GeometricFigure> figures,
                               int width, int height, Integer expectedVersion) {
        requireSignedIn(username);
        requireCanvasWithinLimits(width, height);

        String safeName = normaliseName(name);
        List<GeometricFigure> safeFigures = validateFigures(figures);

        if (id == null || id.isBlank()) {
            return createDrawing(safeName, username, safeFigures, width, height);
        }
        return createVersion(id, safeName, username, safeFigures, width, height, expectedVersion);
    }

    @Transactional(readOnly = true)
    public List<Drawing> getMyDrawings(String username) {
        return withFigures(drawingRepo.findByOwner(username));
    }

    @Transactional(readOnly = true)
    public List<Drawing> getOthersDrawings(String username) {
        return withFigures(drawingRepo.findVisibleTo(username));
    }

    @Transactional(readOnly = true)
    public List<Drawing> getTrashDrawings(String username) {
        return withFigures(drawingRepo.findTrashByOwner(username));
    }

    @Transactional(readOnly = true)
    public List<DrawingShareDTO> getSharedUsersByOwner(String ownerUsername) {
        return drawingShareRepo.findByOwner(ownerUsername);
    }

    @Transactional(readOnly = true)
    public Drawing getDrawingById(String id, String username) {
        if (!accessService.canRead(id, username)) {
            return null;
        }
        return withFigures(drawingRepo.findById(id));
    }

    @Transactional(readOnly = true)
    public Drawing getCurrentDrawingById(String id, String username) {
        if (!accessService.canRead(id, username)) {
            return null;
        }
        Drawing requested = drawingRepo.findById(id);
        if (requested == null) {
            return null;
        }
        return withFigures(drawingRepo.findLatestByParentId(requested.getParentId()));
    }

    @Transactional(readOnly = true)
    public boolean canEdit(String id, String username) {
        return accessService.canWrite(id, username);
    }

    @Transactional(readOnly = true)
    public List<Drawing> getVersionHistory(String drawingId, String username) {
        if (!accessService.canRead(drawingId, username)) {
            return List.of();
        }

        Drawing drawing = drawingRepo.findById(drawingId);
        if (drawing == null) {
            return List.of();
        }
        return withFigures(drawingRepo.findVersions(drawing.getParentId()));
    }

    @Transactional
    public void deleteDrawing(String id, String username) {
        Drawing drawing = accessService.requireOwned(id, username, false, "Only the owner can delete this drawing.");
        drawingRepo.moveToTrash(id, drawing.getOwnerUsername());
    }

    @Transactional
    public void restoreDrawing(String id, String username) {
        accessService.requireOwned(id, username, true, "This drawing cannot be restored.");
        drawingRepo.restore(id, username);
    }

    @Transactional
    public void deletePermanently(String id, String username) {
        accessService.requireOwned(id, username, true, "This drawing cannot be permanently deleted.");
        drawingRepo.deletePermanently(id, username);
    }

    @Transactional
    public void setVisibility(String id, String username, boolean isPublic) {
        accessService.requireOwned(id, username, false, "Only the owner can change visibility.");
        drawingRepo.setVisibility(id, username, isPublic);
    }

    @Transactional
    public void shareDrawing(String id, String ownerUsername, String targetUsername, String permission) {
        accessService.requireOwned(id, ownerUsername, false, "Only the owner can share this drawing.");
        accessService.requireShareTarget(ownerUsername, targetUsername);

        SharePermission parsedPermission = SharePermission.from(permission);
        drawingShareRepo.share(id, ownerUsername, targetUsername, parsedPermission);
    }

    @Transactional
    public void revokeShare(String id, String ownerUsername, String targetUsername) {
        accessService.requireOwned(id, ownerUsername, false, "Only the owner can revoke access.");
        accessService.requireShareTarget(ownerUsername, targetUsername);
        drawingShareRepo.revoke(id, ownerUsername, targetUsername);
    }

    @Transactional
    public Drawing copyDrawing(String id, String username) {
        Drawing source = getDrawingById(id, username);
        if (source == null) {
            throw new DrawingException("This drawing cannot be copied.");
        }

        String copyId = UUID.randomUUID().toString();
        String copyName = copyName(source.getName());
        int copied = drawingRepo.copy(id, copyId, username, copyName);
        if (copied == 0) {
            throw new DrawingException("This drawing cannot be copied.");
        }
        figureRepo.copyFiguresFromDrawing(id, copyId);

        return withFigures(drawingRepo.findById(copyId));
    }

    private Drawing createDrawing(String name, String username, List<GeometricFigure> figures,
                                  int width, int height) {
        String drawingId = UUID.randomUUID().toString();
        return persistVersion(drawingId, drawingId, FIRST_VERSION, name, username, figures, width, height, false);
    }

    private Drawing createVersion(String id, String name, String username, List<GeometricFigure> figures,
                                  int width, int height, Integer expectedVersion) {
        Drawing existing = accessService.requireWritable(id, username, "This drawing cannot be edited.");
        int currentVersion = drawingRepo.lockFamilyAndFindMaxVersion(existing.getParentId());
        if (expectedVersion == null || expectedVersion != currentVersion) {
            throw new DrawingConflictException("The drawing changed in another session. Reload and retry.");
        }
        int nextVersion = currentVersion + 1;

        return persistVersion(
                UUID.randomUUID().toString(),
                existing.getParentId(),
                nextVersion,
                name,
                existing.getOwnerUsername(),
                figures,
                width,
                height,
                existing.isPublic()
        );
    }

    private Drawing persistVersion(String drawingId, String parentId, int versionNumber, String name,
                                   String ownerUsername, List<GeometricFigure> figures,
                                   int width, int height, boolean isPublic) {
        Drawing drawing = new Drawing(drawingId, parentId, versionNumber, name, ownerUsername,
                figures, width, height, isPublic);
        drawingRepo.save(drawing);
        figureRepo.saveAll(drawingId, figures);
        return drawing;
    }

    private static void requireSignedIn(String username) {
        if (username == null) {
            throw new DrawingException("You must be logged in to save a drawing.");
        }
    }

    private static void requireCanvasWithinLimits(int width, int height) {
        if (width < 1 || height < 1) {
            throw new DrawingException("Canvas dimensions must be positive.");
        }
        if (width > DrawingLimits.MAX_CANVAS_SIZE || height > DrawingLimits.MAX_CANVAS_SIZE) {
            throw new DrawingException("Canvas dimensions cannot exceed "
                    + DrawingLimits.MAX_CANVAS_SIZE + " pixels.");
        }
    }

    private static String normaliseName(String name) {
        if (name == null || name.isBlank()) {
            return "Drawing: " + ThreadLocalRandom.current().nextInt(DEFAULT_NAME_LIMIT);
        }

        String trimmed = name.trim();
        if (trimmed.length() > DrawingLimits.MAX_NAME_LENGTH) {
            throw new DrawingException("Drawing name cannot exceed "
                    + DrawingLimits.MAX_NAME_LENGTH + " characters.");
        }
        return trimmed;
    }

    private static List<GeometricFigure> validateFigures(List<GeometricFigure> figures) {
        if (figures == null) {
            return List.of();
        }
        if (figures.size() > DrawingLimits.MAX_FIGURES) {
            throw new DrawingException("A drawing cannot contain more than "
                    + DrawingLimits.MAX_FIGURES + " figures.");
        }

        List<GeometricFigure> safeFigures = new ArrayList<>(figures.size());
        int totalPoints = 0;

        for (GeometricFigure figure : figures) {
            if (figure == null) {
                throw new DrawingException("A figure cannot be empty.");
            }

            String type = normaliseFigureType(figure.getType());
            String color = normaliseFigureColor(figure.getColor());
            requireCoordinate("Figure X coordinate", figure.getX());
            requireCoordinate("Figure Y coordinate", figure.getY());
            requireFigureSize(figure.getSize());

            String name = figure.getName() == null ? null : figure.getName().trim();
            if (name != null && name.length() > DrawingLimits.MAX_NAME_LENGTH) {
                throw new DrawingException("Figure name cannot exceed "
                        + DrawingLimits.MAX_NAME_LENGTH + " characters.");
            }

            List<Point> points = validatePoints(figure.getPoints());
            totalPoints += points.size();
            if (totalPoints > DrawingLimits.MAX_TOTAL_POINTS) {
                throw new DrawingException("A drawing cannot contain more than "
                        + DrawingLimits.MAX_TOTAL_POINTS + " points.");
            }

            figure.setName(name);
            figure.setType(type);
            figure.setColor(color);
            figure.setPoints(points);
            safeFigures.add(figure);
        }

        return safeFigures;
    }

    private static String normaliseFigureType(String type) {
        if (type == null || type.isBlank()) {
            throw new DrawingException("Figure type is required.");
        }

        String normalised = type.trim().toUpperCase(Locale.ROOT);
        if (!DrawingLimits.FIGURE_TYPES.contains(normalised)) {
            throw new DrawingException("Unsupported figure type: " + type + ".");
        }
        return normalised;
    }

    private static String normaliseFigureColor(String color) {
        if (color == null || color.isBlank() || !COLOR_PATTERN.matcher(color.trim()).matches()) {
            throw new DrawingException("Figure colour must be a hexadecimal colour.");
        }
        return color.trim();
    }

    private static List<Point> validatePoints(List<Point> points) {
        if (points == null) {
            return List.of();
        }
        if (points.size() > DrawingLimits.MAX_POINTS_PER_FIGURE) {
            throw new DrawingException("A figure cannot contain more than "
                    + DrawingLimits.MAX_POINTS_PER_FIGURE + " points.");
        }

        for (Point point : points) {
            if (point == null) {
                throw new DrawingException("A point cannot be empty.");
            }
            requireCoordinate("Point X coordinate", point.getX());
            requireCoordinate("Point Y coordinate", point.getY());
        }
        return List.copyOf(points);
    }

    private static void requireCoordinate(String label, int coordinate) {
        if (Math.abs((long) coordinate) > DrawingLimits.MAX_COORDINATE) {
            throw new DrawingException(label + " is out of range.");
        }
    }

    private static void requireFigureSize(int size) {
        if (size < 0 || size > DrawingLimits.MAX_FIGURE_SIZE) {
            throw new DrawingException("Figure size is out of range.");
        }
    }

    private static String copyName(String sourceName) {
        String name = sourceName == null ? "drawing" : sourceName;
        return truncate("Copy of \"" + name + "\"", DrawingLimits.MAX_NAME_LENGTH);
    }

    private static String truncate(String value, int maxLength) {
        if (value.length() <= maxLength) {
            return value;
        }
        return value.substring(0, maxLength - 3) + "...";
    }

    private Drawing withFigures(Drawing drawing) {
        if (drawing == null) {
            return null;
        }
        drawing.setFigures(figureRepo.findByDrawingId(drawing.getId()));
        return drawing;
    }

    private List<Drawing> withFigures(List<Drawing> drawings) {
        if (drawings.isEmpty()) {
            return drawings;
        }

        List<String> drawingIds = drawings.stream()
                .map(Drawing::getId)
                .toList();
        Map<String, List<GeometricFigure>> figuresByDrawing = figureRepo.findByDrawingIds(drawingIds);

        drawings.forEach(drawing ->
                drawing.setFigures(figuresByDrawing.getOrDefault(drawing.getId(), List.of())));
        return drawings;
    }
}
