package cat.liceu.drawings.controllers;

import cat.liceu.drawings.exception.DrawingConflictException;
import cat.liceu.drawings.service.DrawingService;
import cat.liceu.drawings.web.DrawingEvents;
import cat.liceu.drawings.web.SessionUser;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DrawingControllerTest {

    private final DrawingService drawingService = mock(DrawingService.class);
    private final SessionUser sessionUser = mock(SessionUser.class);
    private final DrawingEvents drawingEvents = mock(DrawingEvents.class);
    private final MockMvc mockMvc = MockMvcBuilders
            .standaloneSetup(new DrawingController(drawingService, sessionUser, drawingEvents))
            .build();

    @Test
    void returnsConflictWhenTheDrawingVersionChanged() throws Exception {
        when(sessionUser.require(any(HttpSession.class))).thenReturn("alice");
        when(drawingService.saveDrawing(
                any(), any(), any(), anyList(), anyInt(), anyInt(), any()))
                .thenThrow(new DrawingConflictException("The drawing changed in another session."));

        mockMvc.perform(post("/drawings/save")
                        .contentType("application/json")
                        .content("""
                                {
                                  "id": "version-1",
                                  "name": "Drawing",
                                  "figures": [],
                                  "width": 1200,
                                  "height": 750,
                                  "expectedVersion": 1
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("The drawing changed in another session."));
    }
}
