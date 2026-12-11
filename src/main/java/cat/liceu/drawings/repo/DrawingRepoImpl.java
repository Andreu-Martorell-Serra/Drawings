package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.Drawing;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

@Repository
public class DrawingRepoImpl implements DrawingRepo {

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
        if (id == null) return null;
        try {
            return jdbcTemplate.queryForObject("SELECT * FROM drawings WHERE id = ?", (rs, rowNum) -> mapDrawing(rs), id);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public int setVisibility(String id, String ownerUsername, boolean isPublic) {
        return updateByParent(id, ownerUsername, "UPDATE drawings SET is_public = ?", isPublic);
    }

    @Override
    public void moveToTrashByIdAndUsername(String id, String username) {
        updateByParent(id, username, "UPDATE drawings SET in_trash = TRUE");
    }

    @Override
    public void restoreByIdAndUsername(String id, String username) {
        updateByParent(id, username, "UPDATE drawings SET in_trash = FALSE");
    }

    @Override
    public void deletePermanentlyByIdAndUsername(String id, String username) {
        updateByParent(id, username, "DELETE FROM drawings");
    }

    private int updateByParent(String id, String username, String actionSql, Object... extraParams) {
        if (id == null || username == null) return 0;
        String sql = actionSql + """
                 WHERE owner_username = ?
                   AND parent_id = (
                       SELECT parent_id FROM (
                           SELECT parent_id FROM drawings WHERE id = ? AND owner_username = ?
                       ) AS tmp
                   )
                """;
        List<Object> params = new ArrayList<>(List.of(extraParams));
        params.add(username);
        params.add(id);
        params.add(username);
        return jdbcTemplate.update(sql, params.toArray());
    }

    @Override
    public int copyDrawing(String sourceId, String newId, String newOwnerUsername, String newName) {
        if (sourceId == null || newId == null || newOwnerUsername == null || newName == null) return 0;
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
    public List<Drawing> findByUsername(String username) {
        return findLatestByOwner(username, false);
    }

    @Override
    public List<Drawing> findTrashByUsername(String username) {
        return findLatestByOwner(username, true);
    }

    private List<Drawing> findLatestByOwner(String username, boolean inTrash) {
        if (username == null) return List.of();
        return jdbcTemplate.query(
                """
                SELECT d.*
                FROM drawings d
                WHERE d.owner_username = ?
                  AND d.in_trash = ?
                  AND d.version_number = (
                      SELECT MAX(version_number) FROM drawings WHERE parent_id = d.parent_id
                  )
                ORDER BY d.updated_at DESC
                """,
                (rs, rowNum) -> mapDrawing(rs), username, inTrash
        );
    }

    @Override
    public List<Drawing> findAllExceptUsername(String username) {
        if (username == null) return List.of();
        return jdbcTemplate.query(
                """
                SELECT d.*
                FROM drawings d
                WHERE d.owner_username <> ?
                  AND (
                      (d.in_trash = FALSE AND d.is_public = TRUE)
                      OR EXISTS (
                          SELECT 1 FROM drawing_shares ds
                          WHERE ds.parent_id = d.parent_id AND ds.username = ?
                      )
                  )
                  AND d.version_number = (
                      SELECT MAX(version_number) FROM drawings WHERE parent_id = d.parent_id
                  )
                ORDER BY d.updated_at DESC
                """,
                (rs, rowNum) -> mapDrawing(rs), username, username
        );
    }

    @Override
    public int findMaxVersionByParentId(String parentId) {
        Integer max = jdbcTemplate.queryForObject(
                "SELECT MAX(version_number) FROM drawings WHERE parent_id = ?",
                Integer.class, parentId
        );
        return max == null ? 0 : max;
    }

    @Override
    public List<Drawing> findVersionsByParentId(String parentId) {
        if (parentId == null) return List.of();
        return jdbcTemplate.query(
                "SELECT * FROM drawings WHERE parent_id = ? ORDER BY version_number DESC",
                (rs, rowNum) -> mapDrawing(rs), parentId
        );
    }

    private Drawing mapDrawing(ResultSet rs) throws SQLException {
        Drawing d = new Drawing(
                rs.getString("id"),
                rs.getString("parent_id"),
                rs.getInt("version_number"),
                rs.getString("name"),
                rs.getString("owner_username"),
                new ArrayList<>(),
                rs.getInt("canvas_width"),
                rs.getInt("canvas_height"),
                rs.getBoolean("is_public")
        );
        d.setCreatedAt(rs.getTimestamp("created_at").toLocalDateTime());
        d.setUpdatedAt(rs.getTimestamp("updated_at").toLocalDateTime());
        d.setInTrash(rs.getBoolean("in_trash"));
        return d;
    }
}