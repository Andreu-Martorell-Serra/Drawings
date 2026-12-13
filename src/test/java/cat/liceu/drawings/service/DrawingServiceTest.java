package cat.liceu.drawings.service;

import cat.liceu.drawings.exception.DrawingException;
import cat.liceu.drawings.models.GeometricFigure;
import cat.liceu.drawings.repo.DrawingRepo;
import cat.liceu.drawings.repo.DrawingShareRepo;
import cat.liceu.drawings.repo.FigureRepo;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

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
}
