package cat.liceu.drawings.controllers;

import cat.liceu.drawings.service.LoginService;
import cat.liceu.drawings.web.SessionUser;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LoginControllerTest {

    private final LoginService loginService = mock(LoginService.class);
    private final SessionUser sessionUser = mock(SessionUser.class);
    private final MockMvc mockMvc = MockMvcBuilders
            .standaloneSetup(new LoginController(loginService, sessionUser))
            .build();

    @Test
    void getLogoutRedirectsWithoutChangingTheSession() throws Exception {
        mockMvc.perform(get("/logout"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login"));

        verifyNoInteractions(loginService, sessionUser);
    }
}
