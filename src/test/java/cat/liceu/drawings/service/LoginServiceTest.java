package cat.liceu.drawings.service;

import cat.liceu.drawings.models.User;
import cat.liceu.drawings.repo.UserRepo;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LoginServiceTest {

    private final UserRepo userRepo = mock(UserRepo.class);
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    private final LoginService loginService = new LoginService(userRepo, passwordEncoder);

    @Test
    void upgradesAnExistingPlaintextPasswordAfterSuccessfulLogin() {
        when(userRepo.findByUsername("alice"))
                .thenReturn(new User("Alice", "alice", "old-password"));

        assertTrue(loginService.authenticate("alice", "old-password"));

        verify(userRepo).updatePassword(eq("alice"),
                argThat(encoded -> passwordEncoder.matches("old-password", encoded)));
    }

    @Test
    void doesNotUpgradeAnIncorrectLegacyPassword() {
        when(userRepo.findByUsername("alice"))
                .thenReturn(new User("Alice", "alice", "old-password"));

        assertFalse(loginService.authenticate("alice", "incorrect"));

        verify(userRepo, never()).updatePassword(anyString(), anyString());
    }

    @Test
    void registrationStoresOnlyAnEncodedPassword() {
        when(userRepo.existsByUsername("alice")).thenReturn(false);

        assertTrue(loginService.register("Alice", "alice", "new-password"));

        verify(userRepo).save(argThat(user ->
                user.getUsername().equals("alice")
                        && passwordEncoder.matches("new-password", user.getPassword())));
    }
}
