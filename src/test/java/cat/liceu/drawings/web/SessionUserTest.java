package cat.liceu.drawings.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SessionUserTest {

    @Test
    void changesTheSessionIdentifierBeforeMarkingTheUserSignedIn() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        HttpSession session = mock(HttpSession.class);
        when(request.getSession()).thenReturn(session);

        new SessionUser().signIn(request, "alice");

        verify(request).changeSessionId();
        verify(session).setAttribute(SessionUser.ATTRIBUTE, "alice");
    }
}
