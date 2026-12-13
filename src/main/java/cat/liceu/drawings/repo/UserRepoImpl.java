package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.User;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class UserRepoImpl implements UserRepo {

    private final JdbcTemplate jdbcTemplate;

    public UserRepoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public User findByUsername(String username) {
        if (username == null) {
            return null;
        }
        List<User> users = jdbcTemplate.query(
                "SELECT name, username, password FROM users WHERE username = ?",
                (resultSet, rowNumber) -> new User(
                        resultSet.getString("name"),
                        resultSet.getString("username"),
                        resultSet.getString("password")
                ),
                username
        );
        return users.isEmpty() ? null : users.getFirst();
    }

    @Override
    public boolean existsByUsername(String username) {
        if (username == null) {
            return false;
        }
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM users WHERE username = ?)",
                Boolean.class,
                username
        ));
    }

    @Override
    public void save(User user) {
        jdbcTemplate.update(
                "INSERT INTO users (name, username, password) VALUES (?, ?, ?)",
                user.getName(), user.getUsername(), user.getPassword()
        );
    }

    @Override
    public void updatePassword(String username, String encodedPassword) {
        jdbcTemplate.update(
                "UPDATE users SET password = ? WHERE username = ?",
                encodedPassword, username
        );
    }
}
