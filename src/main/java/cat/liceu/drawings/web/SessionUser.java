package cat.liceu.drawings.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Single access point for the signed-in user stored in the HTTP session.
 */
@Component
public class SessionUser {

    public static final String ATTRIBUTE = "username";

    public Optional<String> find(HttpSession session) {
        if (session == null) {
            return Optional.empty();
        }
        Object value = session.getAttribute(ATTRIBUTE);
        return value instanceof String username ? Optional.of(username) : Optional.empty();
    }

    public String require(HttpSession session) {
        return find(session)
                .orElseThrow(() -> new IllegalStateException("There is no signed-in user in the session."));
    }

    public boolean isSignedIn(HttpSession session) {
        return find(session).isPresent();
    }

    public void signIn(HttpServletRequest request, String username) {
        // Prevent session fixation: an attacker must not be able to reuse a
        // session identifier known before authentication.
        request.changeSessionId();
        request.getSession().setAttribute(ATTRIBUTE, username);
    }

    public void signOut(HttpSession session) {
        session.invalidate();
    }
}
