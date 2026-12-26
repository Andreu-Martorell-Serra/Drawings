package cat.liceu.drawings.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

/**
 * Protects every route under /drawings and keeps controllers free of repeated
 * "am I logged in?" checks.
 */
@Component
public class AuthenticationInterceptor implements HandlerInterceptor {

    private final SessionUser sessionUser;

    public AuthenticationInterceptor(SessionUser sessionUser) {
        this.sessionUser = sessionUser;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        if (sessionUser.isSignedIn(request.getSession(false))) {
            return true;
        }

        if (expectsJson(request)) {
            response.sendError(HttpStatus.UNAUTHORIZED.value());
        } else {
            response.sendRedirect(request.getContextPath() + "/login");
        }
        return false;
    }

    private boolean expectsJson(HttpServletRequest request) {
        String accept = request.getHeader(HttpHeaders.ACCEPT);
        return (accept != null && accept.contains(MediaType.APPLICATION_JSON_VALUE))
                || (accept != null && accept.contains(MediaType.TEXT_EVENT_STREAM_VALUE))
                || request.getRequestURI().endsWith("/save");
    }
}
