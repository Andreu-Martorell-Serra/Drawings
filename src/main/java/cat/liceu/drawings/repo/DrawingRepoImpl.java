package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.Drawing;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

@Repository
public class DrawingRepoImpl implements DrawingRepo {

    /**
     * A drawing is versioned: every row shares a parent_id and only the row with
     * the highest version_number is the current version of that drawing.
     */
    private static final String LATEST_VERSION_CONDITION = """
            d.version_number = (
                SELECT MAX(version_number) FROM drawings WHERE parent_id = d.parent_id
            )""";

    private final JdbcTemplate jdbcTemplate;

    public DrawingRepoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void save(Drawing drawing) {
        jdbcTemplate.update(
                """
                INSERT INTO drawings (
                    id, parent_id, version_number, name, owner_username,
                    canvas_width, canvas_height, is_public
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    parent_id = VALUES(parent_id),
                    version_number = VALUES(version_number),
                    name = VALUES(name),
                    owner_username = VALUES(owner_username),
                    canvas_width = VALUES(canvas_width),
                    canvas_height = VALUES(canvas_height),
                    is_public = VALUES(is_public),
                    updated_at = CURRENT_TIMESTAMP
                """,
                drawing.getId(), drawing.getParentId(), drawing.getVersionNumber(), drawing.getName(),
                drawing.getOwnerUsername(), drawing.getWidth(), drawing.getHeight(), drawing.isPublic()
        );
    }

    @Override
    public Drawing findById(String id) {
        if (id == null) {
            return null;
        }
        return firstOrNull(jdbcTemplate.query(
                "SELECT * FROM drawings WHERE id = ?",
                (resultSet, rowNumber) -> mapDrawing(resultSet),
                id
        ));
    }

    @Override
    public Drawing findLatestByParentId(String parentId) {
        if (parentId == null) {
            return null;
        }
        return firstOrNull(jdbcTemplate.query(
                """
                SELECT * FROM drawings
                WHERE parent_id = ?
                ORDER BY version_number DESC
                LIMIT 1
                """,
                (resultSet, rowNumber) -> mapDrawing(resultSet),
                parentId
        ));
    }

    @Override
    public int setVisibility(String id, String ownerUsername, boolean isPublic) {
        return updateDrawingFamily(id, ownerUsername, "UPDATE drawings SET is_public = ?", isPublic);
    }

    @Override
    public void moveToTrash(String id, String username) {
        updateDrawingFamily(id, username, "UPDATE drawings SET in_trash = TRUE");
    }

    @Override
    public void restore(String id, String username) {
        updateDrawingFamily(id, username, "UPDATE drawings SET in_trash = FALSE");
    }

    @Override
    public void deletePermanently(String id, String username) {
        updateDrawingFamily(id, username, "DELETE FROM drawings");
    }

    private int updateDrawingFamily(String id, String username, String actionSql, Object... actionParams) {
        if (id == null || username == null) {
            return 0;
        }

        String sql = actionSql + """
                 WHERE owner_username = ?
                   AND parent_id = (
                       SELECT parent_id FROM (
                           SELECT parent_id FROM drawings WHERE id = ? AND owner_username = ?
                       ) AS target
                   )
                """;

        List<Object> parameters = new ArrayList<>(List.of(actionParams));
        parameters.add(username);
        parameters.add(id);
        parameters.add(username);
        return jdbcTemplate.update(sql, parameters.toArray());
    }

    @Override
    public int copy(String sourceId, String newId, String newOwnerUsername, String newName) {
        if (sourceId == null || newId == null || newOwnerUsername == null || newName == null) {
            return 0;
        }
        return jdbcTemplate.update(
                """
                INSERT INTO drawings (
                    id, parent_id, version_number, name, owner_username,
                    canvas_width, canvas_height, is_public
                )
                SELECT ?, ?, 1, ?, ?, source.canvas_width, source.canvas_height, FALSE
                FROM drawings source
                WHERE source.id = ?
                """,
                newId, newId, newName, newOwnerUsername, sourceId
        );
    }

    @Override
    public List<Drawing> findByOwner(String username) {
        return findLatestByOwner(username, false);
    }

    @Override
    public List<Drawing> findTrashByOwner(String username) {
        return findLatestByOwner(username, true);
    }

    private List<Drawing> findLatestByOwner(String username, boolean inTrash) {
        if (username == null) {
            return List.of();
        }
        return jdbcTemplate.query(
                """
                SELECT d.*,
                       (SELECT MIN(earlier.created_at)
                        FROM drawings earlier
                        WHERE earlier.parent_id = d.parent_id) AS family_created_at
                FROM drawings d
                WHERE d.owner_username = ?
                  AND d.in_trash = ?
                  AND %s
                ORDER BY d.updated_at DESC
                """.formatted(LATEST_VERSION_CONDITION),
                (resultSet, rowNumber) -> mapDrawingSummary(resultSet),
                username,
                inTrash
        );
    }

    @Override
    public List<Drawing> findVisibleTo(String username) {
        if (username == null) {
            return List.of();
        }
        return jdbcTemplate.query(
                """
                SELECT d.*,
                       (SELECT MIN(earlier.created_at)
                        FROM drawings earlier
                        WHERE earlier.parent_id = d.parent_id) AS family_created_at
                FROM drawings d
                WHERE d.owner_username <> ?
                  AND d.in_trash = FALSE
                  AND (
                      d.is_public = TRUE
                      OR EXISTS (
                          SELECT 1 FROM drawing_shares ds
                          WHERE ds.parent_id = d.parent_id AND ds.username = ?
                      )
                  )
                  AND %s
                ORDER BY d.updated_at DESC
                """.formatted(LATEST_VERSION_CONDITION),
                (resultSet, rowNumber) -> mapDrawingSummary(resultSet),
                username,
                username
        );
    }

    @Override
    public int lockFamilyAndFindMaxVersion(String parentId) {
        if (parentId == null) {
            return 0;
        }
        jdbcTemplate.queryForObject(
                "SELECT id FROM drawings WHERE id = ? FOR UPDATE",
                String.class,
                parentId
        );
        Integer maximum = jdbcTemplate.queryForObject(
                """
                SELECT version_number
                FROM drawings
                WHERE parent_id = ?
                ORDER BY version_number DESC
                LIMIT 1
                FOR UPDATE
                """,
                Integer.class,
                parentId
        );
        return maximum == null ? 0 : maximum;
    }

    @Override
    public List<Drawing> findVersions(String parentId) {
        if (parentId == null) {
            return List.of();
        }
        return jdbcTemplate.query(
                "SELECT * FROM drawings WHERE parent_id = ? ORDER BY version_number DESC",
                (resultSet, rowNumber) -> mapDrawing(resultSet),
                parentId
        );
    }

    private static <T> T firstOrNull(List<T> values) {
        return values.isEmpty() ? null : values.getFirst();
    }

    private static Drawing mapDrawing(ResultSet resultSet) throws SQLException {
        Drawing drawing = new Drawing(
                resultSet.getString("id"),
                resultSet.getString("parent_id"),
                resultSet.getInt("version_number"),
                resultSet.getString("name"),
                resultSet.getString("owner_username"),
                new ArrayList<>(),
                resultSet.getInt("canvas_width"),
                resultSet.getInt("canvas_height"),
                resultSet.getBoolean("is_public")
        );
        drawing.setCreatedAt(resultSet.getTimestamp("created_at").toLocalDateTime());
        drawing.setUpdatedAt(resultSet.getTimestamp("updated_at").toLocalDateTime());
        drawing.setInTrash(resultSet.getBoolean("in_trash"));
        return drawing;
    }

    private static Drawing mapDrawingSummary(ResultSet resultSet) throws SQLException {
        Drawing drawing = mapDrawing(resultSet);
        drawing.setCreatedAt(resultSet.getTimestamp("family_created_at").toLocalDateTime());
        return drawing;
    }
}
