package cat.liceu.drawings.service;

import cat.liceu.drawings.dto.DrawingShareDTO;
import cat.liceu.drawings.models.Drawing;
import cat.liceu.drawings.models.GeometricFigure;
import cat.liceu.drawings.repo.DrawingRepo;
import cat.liceu.drawings.repo.DrawingShareRepo;
import cat.liceu.drawings.repo.FigureRepo;
import cat.liceu.drawings.repo.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class DrawingService {

    @Autowired
    private DrawingRepo drawingRepo;

    @Autowired
    private DrawingShareRepo drawingShareRepo;

    @Autowired
    private FigureRepo figureRepo;

    @Autowired
    private UserRepo userRepo;

    @Transactional
    public Drawing saveDrawing(String id, String name, String username, List<GeometricFigure> figures,
                               int width, int height) {
        if (username == null) throw new IllegalArgumentException("You must be logged in to save a drawing.");
        if (width < 1 || height < 1) throw new IllegalArgumentException("Canvas dimensions must be positive.");

        if (name == null || name.isBlank()) name = "Drawing: " + (int) (Math.random() * 1000);
        if (figures == null) figures = List.of();

        if (id == null || id.isEmpty()) {
            return createDrawing(name, username, figures, width, height);
        }
        return updateDrawing(id, name, username, figures, width, height);
    }

    private Drawing createDrawing(String name, String username, List<GeometricFigure> figures,
                                  int width, int height) {
        String newId = UUID.randomUUID().toString();
        Drawing drawing = new Drawing(newId, newId, 1, name, username, figures, width, height, false);
        drawingRepo.save(drawing);
        figureRepo.saveAll(newId, figures);
        return drawing;
    }

    private Drawing updateDrawing(String id, String name, String username, List<GeometricFigure> figures,
                                  int width, int height) {
        Drawing existing = getWritableDrawing(id, username, "This drawing cannot be edited.");
        String newId = UUID.randomUUID().toString();
        int nextVersion = drawingRepo.findMaxVersionByParentId(existing.getParentId()) + 1;

        Drawing drawing = new Drawing(newId, existing.getParentId(), nextVersion, name,
                existing.getOwnerUsername(), figures, width, height, existing.isPublic());
        drawingRepo.save(drawing);
        figureRepo.saveAll(newId, figures);
        return drawing;
    }

    public List<Drawing> getMyDrawings(String username) {
        return loadFigures(drawingRepo.findByUsername(username));
    }

    public List<Drawing> getOthersDrawings(String username) {
        return loadFigures(drawingRepo.findAllExceptUsername(username));
    }

    public List<Drawing> getTrashDrawings(String username) {
        return loadFigures(drawingRepo.findTrashByUsername(username));
    }

    public List<DrawingShareDTO> getSharedUsersByOwner(String ownerUsername) {
        return drawingShareRepo.findSharesByOwnerUsername(ownerUsername);
    }

    public Drawing getDrawingById(String id, String username) {
        if (!drawingShareRepo.canRead(id, username)) return null;
        return loadFigures(drawingRepo.findById(id));
    }

    public boolean canEdit(String id, String username) {
        return drawingShareRepo.canWrite(id, username);
    }

    public List<Drawing> getVersionHistory(String drawingId, String username) {
        if (!drawingShareRepo.canRead(drawingId, username)) {
            return List.of();
        }
        Drawing drawing = drawingRepo.findById(drawingId);
        if (drawing == null) {
            return List.of();
        }
        return loadFigures(drawingRepo.findVersionsByParentId(drawing.getParentId()));
    }

    @Transactional
    public void deleteDrawing(String id, String username) {
        Drawing drawing = getWritableDrawing(id, username, "This drawing cannot be deleted.");
        drawingRepo.moveToTrashByIdAndUsername(id, drawing.getOwnerUsername());
    }

    @Transactional
    public void restoreDrawing(String id, String username) {
        getOwnedDrawing(id, username, true, "This drawing cannot be restored.");
        drawingRepo.restoreByIdAndUsername(id, username);
    }

    @Transactional
    public void deletePermanently(String id, String username) {
        getOwnedDrawing(id, username, true, "This drawing cannot be permanently deleted.");
        drawingRepo.deletePermanentlyByIdAndUsername(id, username);
    }

    @Transactional
    public void setVisibility(String id, String username, boolean isPublic) {
        getOwnedDrawing(id, username, false, "Only the owner can change visibility.");
        drawingRepo.setVisibility(id, username, isPublic);
    }

    @Transactional
    public void shareDrawing(String id, String ownerUsername, String username, String permission) {
        getOwnedDrawing(id, ownerUsername, false, "Only the owner can share this drawing.");
        validateTargetUser(ownerUsername, username);

        if (userRepo.findByUsername(username) == null) {
            throw new IllegalArgumentException("This user does not exist.");
        }

        if (!"READ".equalsIgnoreCase(permission) && !"WRITE".equalsIgnoreCase(permission)) {
            throw new IllegalArgumentException("Permission must be READ or WRITE.");
        }

        drawingShareRepo.shareWithUser(id, ownerUsername, username, permission.toUpperCase());
    }

    @Transactional
    public void revokeShare(String id, String ownerUsername, String username) {
        getOwnedDrawing(id, ownerUsername, false, "Only the owner can revoke access.");
        validateTargetUser(ownerUsername, username);
        drawingShareRepo.revokeShare(id, ownerUsername, username);
    }

    @Transactional
    public Drawing copyDrawing(String id, String username) {
        Drawing source = getDrawingById(id, username);
        if (source == null) throw new IllegalArgumentException("This drawing cannot be copied.");

        String copyId = UUID.randomUUID().toString();
        String copyName = "Copy of \"" + source.getName() + "\"";
        drawingRepo.copyDrawing(id, copyId, username, copyName);
        figureRepo.copyFiguresFromDrawing(id, copyId);

        return loadFigures(drawingRepo.findById(copyId));
    }

    private void validateTargetUser(String ownerUsername, String username) {
        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("Enter the username you want to share this drawing with.");
        }
        if (username.equals(ownerUsername)) {
            throw new IllegalArgumentException("You cannot share a drawing with yourself.");
        }
    }

    private Drawing getWritableDrawing(String id, String username, String errorMessage) {
        if (id == null || username == null || !drawingShareRepo.canWrite(id, username)) {
            throw new IllegalArgumentException(errorMessage);
        }
        Drawing drawing = drawingRepo.findById(id);
        if (drawing == null) throw new IllegalArgumentException(errorMessage);
        return drawing;
    }

    private Drawing getOwnedDrawing(String id, String username, boolean mustBeInTrash, String errorMessage) {
        if (id == null || username == null) throw new IllegalArgumentException(errorMessage);

        Drawing drawing = drawingRepo.findById(id);
        if (drawing == null || !username.equals(drawing.getOwnerUsername()) || drawing.isInTrash() != mustBeInTrash) {
            throw new IllegalArgumentException(errorMessage);
        }
        return drawing;
    }

    private Drawing loadFigures(Drawing drawing) {
        if (drawing != null) {
            drawing.setFigures(figureRepo.findByDrawingId(drawing.getId()));
        }
        return drawing;
    }

    private List<Drawing> loadFigures(List<Drawing> drawings) {
        for (Drawing drawing : drawings) {
            loadFigures(drawing);
        }
        return drawings;
    }
}