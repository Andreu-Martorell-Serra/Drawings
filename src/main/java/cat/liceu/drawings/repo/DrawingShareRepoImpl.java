package cat.liceu.drawings.repo;

import cat.liceu.drawings.dto.DrawingShareDTO;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class DrawingShareRepoImpl implements DrawingShareRepo {

    private final JdbcTemplate jdbcTemplate;

    public DrawingShareRepoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public boolean canRead(String id, String username) {
        if (id == null || username == null) return false;
        Integer count = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM drawings d
                WHERE d.id = ?
                  AND (
                      (d.in_trash = FALSE AND (d.owner_username = ? OR d.is_public = TRUE))
                      OR EXISTS (
                          SELECT 1 FROM drawing_shares ds
                          WHERE ds.parent_id = d.parent_id AND ds.username = ?
                      )
                  )
                """,
                Integer.class, id, username, username
        );
        return count != null && count > 0;
    }

    @Override
    public boolean canWrite(String id, String username) {
        if (id == null || username == null) return false;
        Integer count = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM drawings d
                WHERE d.id = ?
                  AND d.in_trash = FALSE
                  AND (
                      d.owner_username = ?
                      OR EXISTS (
                          SELECT 1 FROM drawing_shares ds
                          WHERE ds.parent_id = d.parent_id
                            AND ds.username = ?
                            AND ds.permission = 'WRITE'
                      )
                  )
                """,
                Integer.class, id, username, username
        );
        return count != null && count > 0;
    }

    @Override
    public int shareWithUser(String id, String ownerUsername, String username, String permission) {
        if (id == null || ownerUsername == null || username == null) return 0;
        if (!"READ".equals(permission) && !"WRITE".equals(permission)) {
            throw new IllegalArgumentException("Permission must be READ or WRITE.");
        }
        return jdbcTemplate.update(
                """
                INSERT INTO drawing_shares (parent_id, username, permission)
                SELECT parent_id, ?, ?
                FROM drawings
                WHERE id = ? AND owner_username = ?
                ON DUPLICATE KEY UPDATE permission = VALUES(permission)
                """,
                username, permission, id, ownerUsername
        );
    }

    @Override
    public int revokeShare(String id, String ownerUsername, String username) {
        if (id == null || ownerUsername == null || username == null) return 0;
        return jdbcTemplate.update(
                """
                DELETE FROM drawing_shares
                WHERE username = ?
                  AND parent_id = (
                      SELECT parent_id FROM drawings WHERE id = ? AND owner_username = ?
                  )
                """,
                username, id, ownerUsername
        );
    }

    @Override
    public List<DrawingShareDTO> findSharesByOwnerUsername(String ownerUsername) {
        if (ownerUsername == null) return List.of();
        return jdbcTemplate.query(
                """
                SELECT ds.parent_id, ds.username, ds.permission
                FROM drawing_shares ds
                JOIN drawings d ON d.id = ds.parent_id
                WHERE d.owner_username = ?
                ORDER BY ds.parent_id, ds.username
                """,
                (rs, rowNum) -> new DrawingShareDTO(
                        rs.getString("parent_id"),
                        rs.getString("username"),
                        rs.getString("permission")
                ),
                ownerUsername
        );
    }
}