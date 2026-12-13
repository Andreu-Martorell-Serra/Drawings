package cat.liceu.drawings.service;

import cat.liceu.drawings.exception.DrawingException;
import cat.liceu.drawings.models.Drawing;
import cat.liceu.drawings.repo.DrawingRepo;
import cat.liceu.drawings.repo.DrawingShareRepo;
import cat.liceu.drawings.repo.UserRepo;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DrawingAccessServiceTest {

    private final DrawingRepo drawingRepo = mock(DrawingRepo.class);
    private final DrawingShareRepo drawingShareRepo = mock(DrawingShareRepo.class);
    private final UserRepo userRepo = mock(UserRepo.class);
    private final DrawingAccessService accessService =
            new DrawingAccessService(drawingRepo, drawingShareRepo, userRepo);

    @Test
    void writeShareDoesNotAllowAUserToDeleteTheOwnersDrawing() {
        Drawing drawing = drawing("alice", false);
        when(drawingRepo.findById("drawing-id")).thenReturn(drawing);

        assertThrows(DrawingException.class,
                () -> accessService.requireOwned("drawing-id", "bob", false, "Not the owner."));
    }

    @Test
    void ownerCannotEditADrawingInTheTrash() {
        Drawing drawing = drawing("alice", true);
        when(drawingRepo.findById("drawing-id")).thenReturn(drawing);

        assertThrows(DrawingException.class,
                () -> accessService.requireOwned("drawing-id", "alice", false, "Unavailable."));
    }

    @Test
    void writableAccessRequiresAnExplicitWritePermission() {
        when(drawingShareRepo.canWrite("drawing-id", "bob")).thenReturn(false);

        assertThrows(DrawingException.class,
                () -> accessService.requireWritable("drawing-id", "bob", "Cannot edit."));
    }

    private static Drawing drawing(String owner, boolean inTrash) {
        Drawing drawing = new Drawing(
                "drawing-id", "drawing-id", 1, "Drawing", owner, List.of(), 1200, 750, false);
        drawing.setInTrash(inTrash);
        return drawing;
    }
}
