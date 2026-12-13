package cat.liceu.drawings.repo;

import cat.liceu.drawings.dto.DrawingShareDTO;
import cat.liceu.drawings.models.SharePermission;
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
        if (id == null || username == null) {
            return false;
        }
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                """
                SELECT EXISTS (
                    SELECT 1
                    FROM drawings d
                    WHERE d.id = ?
                      AND d.in_trash = FALSE
                      AND (
                          d.owner_username = ?
                          OR d.is_public = TRUE
                          OR EXISTS (
                              SELECT 1 FROM drawing_shares ds
                              WHERE ds.parent_id = d.parent_id AND ds.username = ?
                          )
                      )
                )
                """,
                Boolean.class,
                id, username, username
        ));
    }

    @Override
    public boolean canWrite(String id, String username) {
        if (id == null || username == null) {
            return false;
        }
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                """
                SELECT EXISTS (
                    SELECT 1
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
                )
                """,
                Boolean.class,
                id, username, username
        ));
    }

    @Override
    public int share(String id, String ownerUsername, String username, SharePermission permission) {
        if (id == null || ownerUsername == null || username == null || permission == null) {
            return 0;
        }
        return jdbcTemplate.update(
                """
                INSERT INTO drawing_shares (parent_id, username, permission)
                SELECT parent_id, ?, ?
                FROM drawings
                WHERE id = ? AND owner_username = ?
                ON DUPLICATE KEY UPDATE permission = VALUES(permission)
                """,
                username, permission.name(), id, ownerUsername
        );
    }

    @Override
    public int revoke(String id, String ownerUsername, String username) {
        if (id == null || ownerUsername == null || username == null) {
            return 0;
        }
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
    public List<DrawingShareDTO> findByOwner(String ownerUsername) {
        if (ownerUsername == null) {
            return List.of();
        }
        return jdbcTemplate.query(
                """
                SELECT ds.parent_id, ds.username, ds.permission
                FROM drawing_shares ds
                JOIN drawings d ON d.id = ds.parent_id
                WHERE d.owner_username = ?
                ORDER BY ds.parent_id, ds.username
                """,
                (resultSet, rowNumber) -> new DrawingShareDTO(
                        resultSet.getString("parent_id"),
                        resultSet.getString("username"),
                        resultSet.getString("permission")
                ),
                ownerUsername
        );
    }
}
