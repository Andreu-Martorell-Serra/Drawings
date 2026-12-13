package cat.liceu.drawings.service;

import cat.liceu.drawings.models.User;
import cat.liceu.drawings.repo.UserRepo;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class LoginService {

    private final UserRepo userRepo;
    private final PasswordEncoder passwordEncoder;

    public LoginService(UserRepo userRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    public boolean authenticate(String username, String password) {
        User user = userRepo.findByUsername(username);
        if (user == null || user.getPassword() == null || password == null) {
            return false;
        }

        String storedPassword = user.getPassword();
        if (isEncoded(storedPassword)) {
            return passwordEncoder.matches(password, storedPassword);
        }

        // Existing accounts predate password hashing. Verify them once and
        // replace the plaintext value as soon as they log in.
        if (!storedPassword.equals(password)) {
            return false;
        }
        userRepo.updatePassword(username, passwordEncoder.encode(password));
        return true;
    }

    public boolean register(String name, String username, String password) {
        if (userRepo.existsByUsername(username)) {
            return false;
        }
        userRepo.save(new User(name, username, passwordEncoder.encode(password)));
        return true;
    }

    private static boolean isEncoded(String password) {
        return password.startsWith("$2a$")
                || password.startsWith("$2b$")
                || password.startsWith("$2y$");
    }
}
