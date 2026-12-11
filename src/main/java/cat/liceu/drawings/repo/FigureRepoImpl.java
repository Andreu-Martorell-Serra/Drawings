package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.GeometricFigure;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;

@Repository
public class FigureRepoImpl implements FigureRepo {

    private final JdbcTemplate jdbcTemplate;

    public FigureRepoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void saveAll(String drawingId, List<GeometricFigure> figures) {
        if (drawingId == null || figures == null || figures.isEmpty()) {
            return;
        }

        for (int i = 0; i < figures.size(); i++) {
            GeometricFigure figure = figures.get(i);
            String figureId = insertFigure(drawingId, figure, i);
            insertPoints(figureId, figure.getPoints());
        }
    }

    @Override
    public void copyFiguresFromDrawing(String sourceDrawingId, String targetDrawingId) {
        if (sourceDrawingId == null || targetDrawingId == null) {
            return;
        }

        saveAll(targetDrawingId, findByDrawingId(sourceDrawingId));
    }

    private String insertFigure(String drawingId, GeometricFigure figure, int orderIndex) {
        String figureId = UUID.randomUUID().toString();

        jdbcTemplate.update(
                "INSERT INTO figures (id, drawing_id, name, figure_type, color, x, y, size, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                figureId, drawingId, figure.getName(), figure.getType(), figure.getColor(), figure.getX(), figure.getY(), figure.getSize(), orderIndex
        );

        return figureId;
    }

    private void insertPoints(String figureId, List<GeometricFigure.Point> points) {
        if (points == null || points.isEmpty()) {
            return;
        }

        for (int i = 0; i < points.size(); i++) {
            GeometricFigure.Point point = points.get(i);
            jdbcTemplate.update(
                    "INSERT INTO figure_points (figure_id, x, y, order_index) VALUES (?, ?, ?, ?)",
                    figureId, point.getX(), point.getY(), i
            );
        }
    }

    @Override
    public List<GeometricFigure> findByDrawingId(String drawingId) {
        if (drawingId == null) {
            return List.of();
        }

        return jdbcTemplate.query(
                "SELECT id, name, figure_type, color, x, y, size " +
                        "FROM figures WHERE drawing_id = ? ORDER BY order_index",
                (rs, rowNumber) -> mapFigure(rs), drawingId
        );
    }

    private List<GeometricFigure.Point> findPointsByFigureId(String figureId) {
        return jdbcTemplate.query(
                "SELECT x, y FROM figure_points WHERE figure_id = ? ORDER BY order_index",
                (rs, rowNumber) -> new GeometricFigure.Point(rs.getInt("x"), rs.getInt("y")),
                figureId
        );
    }

    private GeometricFigure mapFigure(ResultSet rs) throws SQLException {
        GeometricFigure figure = new GeometricFigure();
        figure.setName(rs.getString("name"));
        figure.setType(rs.getString("figure_type"));
        figure.setColor(rs.getString("color"));
        figure.setX(rs.getInt("x"));
        figure.setY(rs.getInt("y"));
        figure.setSize(rs.getInt("size"));
        figure.setPoints(findPointsByFigureId(rs.getString("id")));
        return figure;
    }
}