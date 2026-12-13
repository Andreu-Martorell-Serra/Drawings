package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.GeometricFigure;

import java.util.Collection;
import java.util.List;
import java.util.Map;

public interface FigureRepo {
    List<GeometricFigure> findByDrawingId(String drawingId);

    Map<String, List<GeometricFigure>> findByDrawingIds(Collection<String> drawingIds);

    void saveAll(String drawingId, List<GeometricFigure> figures);

    void copyFiguresFromDrawing(String sourceDrawingId, String targetDrawingId);
}
