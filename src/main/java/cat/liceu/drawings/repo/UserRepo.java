package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.User;

public interface UserRepo {
    User findByUsername(String username);

    boolean existsByUsername(String username);

    void save(User user);

    void updatePassword(String username, String encodedPassword);
}
