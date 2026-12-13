package cat.liceu.drawings.service;

import cat.liceu.drawings.exception.DrawingException;
import cat.liceu.drawings.models.Drawing;
import cat.liceu.drawings.repo.DrawingRepo;
import cat.liceu.drawings.repo.DrawingShareRepo;
import cat.liceu.drawings.repo.UserRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Central place for ownership and permission rules. Keeping these checks here
 * avoids repeating them in every public service operation.
 */
@Service
@Transactional(readOnly = true)
public class DrawingAccessService {

    private final DrawingRepo drawingRepo;
    private final DrawingShareRepo drawingShareRepo;
    private final UserRepo userRepo;

    public DrawingAccessService(DrawingRepo drawingRepo, DrawingShareRepo drawingShareRepo, UserRepo userRepo) {
        this.drawingRepo = drawingRepo;
        this.drawingShareRepo = drawingShareRepo;
        this.userRepo = userRepo;
    }

    public boolean canRead(String drawingId, String username) {
        return drawingShareRepo.canRead(drawingId, username);
    }

    public boolean canWrite(String drawingId, String username) {
        return drawingShareRepo.canWrite(drawingId, username);
    }

    public Drawing requireWritable(String drawingId, String username, String errorMessage) {
        if (drawingId == null || username == null || !drawingShareRepo.canWrite(drawingId, username)) {
            throw new DrawingException(errorMessage);
        }
        return requireExisting(drawingId, errorMessage);
    }

    public Drawing requireOwned(String drawingId, String username, boolean mustBeInTrash, String errorMessage) {
        if (drawingId == null || username == null) {
            throw new DrawingException(errorMessage);
        }

        Drawing drawing = requireExisting(drawingId, errorMessage);
        boolean isOwner = username.equals(drawing.getOwnerUsername());
        boolean hasExpectedTrashState = drawing.isInTrash() == mustBeInTrash;
        if (!isOwner || !hasExpectedTrashState) {
            throw new DrawingException(errorMessage);
        }
        return drawing;
    }

    public void requireShareTarget(String ownerUsername, String targetUsername) {
        if (targetUsername == null || targetUsername.isBlank()) {
            throw new DrawingException("Enter the username you want to share this drawing with.");
        }
        if (targetUsername.equals(ownerUsername)) {
            throw new DrawingException("You cannot share a drawing with yourself.");
        }
        if (userRepo.findByUsername(targetUsername) == null) {
            throw new DrawingException("This user does not exist.");
        }
    }

    private Drawing requireExisting(String drawingId, String errorMessage) {
        Drawing drawing = drawingRepo.findById(drawingId);
        if (drawing == null) {
            throw new DrawingException(errorMessage);
        }
        return drawing;
    }
}
