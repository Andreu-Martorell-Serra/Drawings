package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.GeometricFigure;
import cat.liceu.drawings.models.GeometricFigure.Point;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@Repository
public class FigureRepoImpl implements FigureRepo {

    private static final String SELECT_FIGURES = """
            SELECT id, drawing_id, name, figure_type, color, x, y, size
            FROM figures
            WHERE drawing_id IN (:drawingIds)
            ORDER BY drawing_id, order_index
            """;

    private static final String SELECT_POINTS = """
            SELECT figure_id, x, y
            FROM figure_points
            WHERE figure_id IN (:figureIds)
            ORDER BY figure_id, order_index
            """;

    private static final String INSERT_FIGURE = """
            INSERT INTO figures (
                id, drawing_id, name, figure_type, color, x, y, size, order_index
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;

    private static final String INSERT_POINT = """
            INSERT INTO figure_points (figure_id, x, y, order_index)
            VALUES (?, ?, ?, ?)
            """;

    private final JdbcTemplate jdbcTemplate;
    private final NamedParameterJdbcTemplate namedJdbcTemplate;

    public FigureRepoImpl(JdbcTemplate jdbcTemplate, NamedParameterJdbcTemplate namedJdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.namedJdbcTemplate = namedJdbcTemplate;
    }

    @Override
    public List<GeometricFigure> findByDrawingId(String drawingId) {
        if (drawingId == null) {
            return List.of();
        }
        return findByDrawingIds(List.of(drawingId)).getOrDefault(drawingId, List.of());
    }

    @Override
    public Map<String, List<GeometricFigure>> findByDrawingIds(Collection<String> drawingIds) {
        List<String> ids = distinctIds(drawingIds);
        if (ids.isEmpty()) {
            return Map.of();
        }

        List<FigureRow> rows = findFigureRows(ids);
        List<String> figureIds = rows.stream().map(FigureRow::id).toList();
        Map<String, List<Point>> pointsByFigure = findPointsByFigure(figureIds);

        Map<String, List<GeometricFigure>> figuresByDrawing = new LinkedHashMap<>();
        for (FigureRow row : rows) {
            List<Point> points = pointsByFigure.getOrDefault(row.id(), List.of());
            figuresByDrawing
                    .computeIfAbsent(row.drawingId(), key -> new ArrayList<>())
                    .add(row.toFigure(points));
        }
        return figuresByDrawing;
    }

    @Override
    public void saveAll(String drawingId, List<GeometricFigure> figures) {
        if (drawingId == null || figures == null || figures.isEmpty()) {
            return;
        }

        for (int index = 0; index < figures.size(); index++) {
            GeometricFigure figure = figures.get(index);
            String figureId = insertFigure(drawingId, figure, index);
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

    private List<FigureRow> findFigureRows(List<String> drawingIds) {
        return namedJdbcTemplate.query(
                SELECT_FIGURES,
                new MapSqlParameterSource("drawingIds", drawingIds),
                (resultSet, rowNumber) -> mapFigureRow(resultSet)
        );
    }

    private Map<String, List<Point>> findPointsByFigure(List<String> figureIds) {
        if (figureIds.isEmpty()) {
            return Map.of();
        }

        Map<String, List<Point>> pointsByFigure = new HashMap<>();
        RowCallbackHandler collectPoints = resultSet -> pointsByFigure
                .computeIfAbsent(resultSet.getString("figure_id"), key -> new ArrayList<>())
                .add(new Point(resultSet.getInt("x"), resultSet.getInt("y")));

        namedJdbcTemplate.query(
                SELECT_POINTS,
                new MapSqlParameterSource("figureIds", figureIds),
                collectPoints
        );
        return pointsByFigure;
    }

    private String insertFigure(String drawingId, GeometricFigure figure, int orderIndex) {
        String figureId = UUID.randomUUID().toString();

        jdbcTemplate.update(
                INSERT_FIGURE,
                figureId, drawingId, figure.getName(), figure.getType(), figure.getColor(),
                figure.getX(), figure.getY(), figure.getSize(), orderIndex
        );

        return figureId;
    }

    private void insertPoints(String figureId, List<Point> points) {
        if (points == null || points.isEmpty()) {
            return;
        }

        List<Object[]> parameters = new ArrayList<>(points.size());
        for (int index = 0; index < points.size(); index++) {
            Point point = points.get(index);
            parameters.add(new Object[]{figureId, point.getX(), point.getY(), index});
        }
        jdbcTemplate.batchUpdate(INSERT_POINT, parameters);
    }

    private static List<String> distinctIds(Collection<String> drawingIds) {
        if (drawingIds == null) {
            return List.of();
        }
        return drawingIds.stream()
                .filter(Objects::nonNull)
                .filter(id -> !id.isBlank())
                .distinct()
                .toList();
    }

    private static FigureRow mapFigureRow(ResultSet resultSet) throws SQLException {
        return new FigureRow(
                resultSet.getString("id"),
                resultSet.getString("drawing_id"),
                resultSet.getString("name"),
                resultSet.getString("figure_type"),
                resultSet.getString("color"),
                resultSet.getInt("x"),
                resultSet.getInt("y"),
                resultSet.getInt("size")
        );
    }

    private record FigureRow(String id, String drawingId, String name, String type,
                             String color, int x, int y, int size) {

        private GeometricFigure toFigure(List<Point> points) {
            GeometricFigure figure = new GeometricFigure();
            figure.setName(name);
            figure.setType(type);
            figure.setColor(color);
            figure.setX(x);
            figure.setY(y);
            figure.setSize(size);
            figure.setPoints(points);
            return figure;
        }
    }
}
