package cat.liceu.drawings.service;

import cat.liceu.drawings.exception.DrawingException;
import cat.liceu.drawings.exception.DrawingConflictException;
import cat.liceu.drawings.models.Drawing;
import cat.liceu.drawings.models.GeometricFigure;
import cat.liceu.drawings.repo.DrawingRepo;
import cat.liceu.drawings.repo.DrawingShareRepo;
import cat.liceu.drawings.repo.FigureRepo;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class DrawingServiceTest {

    private final DrawingRepo drawingRepo = mock(DrawingRepo.class);
    private final DrawingShareRepo drawingShareRepo = mock(DrawingShareRepo.class);
    private final FigureRepo figureRepo = mock(FigureRepo.class);
    private final DrawingAccessService accessService = mock(DrawingAccessService.class);
    private final DrawingService drawingService =
            new DrawingService(drawingRepo, drawingShareRepo, figureRepo, accessService);

    @Test
    void rejectsUnsupportedFigureTypesBeforeWriting() {
        GeometricFigure figure = new GeometricFigure(null, "NOT_A_SHAPE", "#123456", 0, 0);

        assertThrows(DrawingException.class,
                () -> drawingService.saveDrawing(null, "Drawing", "alice", List.of(figure), 1200, 750));

        verifyNoInteractions(drawingRepo, figureRepo);
    }

    @Test
    void rejectsInvalidHexColoursBeforeWriting() {
        GeometricFigure figure = new GeometricFigure(null, "CIRCLE", "#12345", 0, 0);

        assertThrows(DrawingException.class,
                () -> drawingService.saveDrawing(null, "Drawing", "alice", List.of(figure), 1200, 750));

        verifyNoInteractions(drawingRepo, figureRepo);
    }

    @Test
    void rejectsCanvasDimensionsOutsideTheSupportedRange() {
        assertThrows(DrawingException.class,
                () -> drawingService.saveDrawing(null, "Drawing", "alice", List.of(),
                        4001, 750));

        verifyNoInteractions(drawingRepo, figureRepo);
    }

    @Test
    void checksTheLockedLatestVersionBeforeSaving() {
        Drawing requestedVersion = new Drawing(
                "version-1", "drawing-family", 1, "Drawing", "alice", List.of(), 1200, 750, false);
        when(accessService.requireWritable("version-1", "alice", "This drawing cannot be edited."))
                .thenReturn(requestedVersion);
        when(drawingRepo.lockFamilyAndFindMaxVersion("drawing-family")).thenReturn(2);

        DrawingConflictException exception = assertThrows(DrawingConflictException.class,
                () -> drawingService.saveDrawing("version-1", "Drawing", "alice", List.of(),
                        1200, 750, 1));

        assertEquals("The drawing changed in another session. Reload and retry.", exception.getMessage());
        var order = inOrder(accessService, drawingRepo);
        order.verify(accessService).requireWritable(
                "version-1", "alice", "This drawing cannot be edited.");
        order.verify(drawingRepo).lockFamilyAndFindMaxVersion("drawing-family");
        verify(drawingRepo, never()).save(any(Drawing.class));
        verifyNoInteractions(figureRepo);
    }

    @Test
    void requiresAnExpectedVersionWhenUpdatingAnExistingDrawing() {
        Drawing requestedVersion = new Drawing(
                "version-1", "drawing-family", 1, "Drawing", "alice", List.of(), 1200, 750, false);
        when(accessService.requireWritable("version-1", "alice", "This drawing cannot be edited."))
                .thenReturn(requestedVersion);
        when(drawingRepo.lockFamilyAndFindMaxVersion("drawing-family")).thenReturn(1);

        assertThrows(DrawingConflictException.class,
                () -> drawingService.saveDrawing("version-1", "Drawing", "alice", List.of(),
                        1200, 750, null));

        verify(drawingRepo, never()).save(any(Drawing.class));
        verifyNoInteractions(figureRepo);
    }

    @Test
    void resolvesAnOlderVersionIdToTheLatestReadableDrawing() {
        Drawing requestedVersion = new Drawing(
                "version-1", "drawing-family", 1, "Old name", "alice", List.of(), 1200, 750, false);
        Drawing currentVersion = new Drawing(
                "version-2", "drawing-family", 2, "Current name", "alice", List.of(), 800, 600, false);
        when(accessService.canRead("version-1", "alice")).thenReturn(true);
        when(drawingRepo.findById("version-1")).thenReturn(requestedVersion);
        when(drawingRepo.findLatestByParentId("drawing-family")).thenReturn(currentVersion);
        when(figureRepo.findByDrawingId("version-2")).thenReturn(List.of());

        assertSame(currentVersion, drawingService.getCurrentDrawingById("version-1", "alice"));
    }

    @Test
    void doesNotResolveTheLatestDrawingForAnUnauthorizedUser() {
        when(accessService.canRead("version-1", "mallory")).thenReturn(false);

        assertNull(drawingService.getCurrentDrawingById("version-1", "mallory"));

        verifyNoInteractions(drawingRepo, figureRepo);
    }
}
