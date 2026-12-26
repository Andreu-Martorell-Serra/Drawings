package cat.liceu.drawings.controllers;

import cat.liceu.drawings.dto.DrawingDTO;
import cat.liceu.drawings.exception.DrawingConflictException;
import cat.liceu.drawings.exception.DrawingException;
import cat.liceu.drawings.models.Drawing;
import cat.liceu.drawings.service.DrawingService;
import cat.liceu.drawings.web.SessionUser;
import cat.liceu.drawings.web.DrawingEvents;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.MediaType;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.Map;

@Controller
@RequestMapping("/drawings")
public class DrawingController {

    private static final String EDITOR_VIEW = "editor";
    private static final String HISTORY_REDIRECT = "redirect:/drawings/history";
    private static final String BIN_REDIRECT = "redirect:/drawings/bin";

    private final DrawingService drawingService;
    private final SessionUser sessionUser;
    private final DrawingEvents drawingEvents;

    public DrawingController(DrawingService drawingService, SessionUser sessionUser, DrawingEvents drawingEvents) {
        this.drawingService = drawingService;
        this.sessionUser = sessionUser;
        this.drawingEvents = drawingEvents;
    }

    @GetMapping(path = "/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter events(@RequestParam String id, HttpSession session) {
        String username = sessionUser.require(session);
        Drawing drawing = drawingService.getDrawingById(id, username);
        if (drawing == null) {
            throw new DrawingException("You do not have access to this drawing.");
        }
        return drawingEvents.subscribe(drawing.getParentId());
    }

    @GetMapping("/data")
    @ResponseBody
    public Drawing data(@RequestParam String id, HttpSession session) {
        String username = sessionUser.require(session);
        Drawing drawing = drawingService.getCurrentDrawingById(id, username);
        if (drawing == null) {
            throw new DrawingException("You do not have access to this drawing.");
        }
        return drawing;
    }

    @GetMapping("/editor")
    public String editor(@RequestParam(required = false) String id, HttpSession session, Model model,
                         RedirectAttributes redirectAttributes) {
        String username = sessionUser.require(session);
        model.addAttribute("username", username);
        model.addAttribute("canEdit", true);

        if (id == null) {
            return EDITOR_VIEW;
        }
        return loadDrawingIntoModel(id, username, model, redirectAttributes);
    }

    @GetMapping("/bin")
    public String bin(HttpSession session, Model model) {
        String username = sessionUser.require(session);
        model.addAttribute("username", username);
        model.addAttribute("trashDrawings", drawingService.getTrashDrawings(username));
        return "bin";
    }

    @GetMapping("/history")
    public String history(HttpSession session, Model model) {
        String username = sessionUser.require(session);
        model.addAttribute("username", username);
        model.addAttribute("myDrawings", drawingService.getMyDrawings(username));
        model.addAttribute("sharedUsersByDrawing", drawingService.getSharedUsersByOwner(username));
        model.addAttribute("othersDrawings", drawingService.getOthersDrawings(username));
        return "history";
    }

    @PostMapping("/save")
    @ResponseBody
    public Drawing save(@Valid @RequestBody DrawingDTO request, HttpSession session) {
        String username = sessionUser.require(session);
        Drawing saved = drawingService.saveDrawing(
                request.getId(),
                request.getName(),
                username,
                request.getFigures(),
                request.getWidth(),
                request.getHeight(),
                request.getExpectedVersion()
        );
        drawingEvents.publish(saved.getParentId(), saved.getVersionNumber());
        return saved;
    }

    @PostMapping("/visibility")
    public String changeVisibility(@RequestParam String id,
                                   @RequestParam(defaultValue = "false") boolean isPublic,
                                   HttpSession session,
                                   RedirectAttributes redirectAttributes) {
        String username = sessionUser.require(session);
        return runCommand(redirectAttributes, "Drawing visibility updated.", "Could not update the visibility.",
                HISTORY_REDIRECT, () -> drawingService.setVisibility(id, username, isPublic));
    }

    @PostMapping("/share")
    public String shareDrawing(@RequestParam String id,
                               @RequestParam(required = false) String username,
                               @RequestParam(required = false) String permission,
                               HttpSession session,
                               RedirectAttributes redirectAttributes) {
        String ownerUsername = sessionUser.require(session);
        return runCommand(redirectAttributes, "Drawing access updated.",
                "Could not share the drawing with this user.", HISTORY_REDIRECT,
                () -> drawingService.shareDrawing(id, ownerUsername, username, permission));
    }

    @PostMapping("/revoke-share")
    public String revokeShare(@RequestParam String id,
                              @RequestParam(required = false) String username,
                              HttpSession session,
                              RedirectAttributes redirectAttributes) {
        String ownerUsername = sessionUser.require(session);
        return runCommand(redirectAttributes, "Drawing access revoked.", "Could not revoke the drawing access.",
                HISTORY_REDIRECT, () -> drawingService.revokeShare(id, ownerUsername, username));
    }

    @PostMapping("/copy")
    public String copyDrawing(@RequestParam String id, HttpSession session, RedirectAttributes redirectAttributes) {
        String username = sessionUser.require(session);
        return runCommand(redirectAttributes, "Drawing copied.", "Could not copy the drawing.",
                HISTORY_REDIRECT, () -> drawingService.copyDrawing(id, username));
    }

    @PostMapping("/delete")
    public String deleteDrawing(@RequestParam String id, HttpSession session,
                                RedirectAttributes redirectAttributes) {
        String username = sessionUser.require(session);
        return runCommand(redirectAttributes, "Drawing moved to the trash.", "Could not move the drawing to the trash.",
                HISTORY_REDIRECT, () -> drawingService.deleteDrawing(id, username));
    }

    @PostMapping("/restore")
    public String restoreDrawing(@RequestParam String id, HttpSession session,
                                 RedirectAttributes redirectAttributes) {
        String username = sessionUser.require(session);
        return runCommand(redirectAttributes, "Drawing restored.", "Could not restore the drawing.",
                BIN_REDIRECT, () -> drawingService.restoreDrawing(id, username));
    }

    @PostMapping("/delete-permanently")
    public String deletePermanently(@RequestParam String id, HttpSession session,
                                    RedirectAttributes redirectAttributes) {
        String username = sessionUser.require(session);
        return runCommand(redirectAttributes, "Drawing deleted permanently.", "Could not delete the drawing.",
                BIN_REDIRECT, () -> drawingService.deletePermanently(id, username));
    }

    @ExceptionHandler(DrawingException.class)
    @ResponseBody
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleDrawingException(DrawingException exception) {
        return Map.of("error", exception.getMessage());
    }

    @ExceptionHandler(DrawingConflictException.class)
    @ResponseBody
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String, String> handleDrawingConflict(DrawingConflictException exception) {
        return Map.of("error", exception.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseBody
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleValidationException(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(DefaultMessageSourceResolvable::getDefaultMessage)
                .orElse("The drawing data is not valid.");
        return Map.of("error", message);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseBody
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleUnreadableException() {
        return Map.of("error", "The drawing data is not valid JSON.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    @ResponseBody
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleDataIntegrityException() {
        return Map.of("error", "The drawing data could not be saved.");
    }

    private String loadDrawingIntoModel(String id, String username, Model model,
                                        RedirectAttributes redirectAttributes) {
        Drawing drawing = drawingService.getDrawingById(id, username);
        if (drawing == null) {
            redirectAttributes.addFlashAttribute("error",
                    "The drawing could not be found or you do not have access to it.");
            return HISTORY_REDIRECT;
        }

        model.addAttribute("drawing", drawing);
        model.addAttribute("versions", drawingService.getVersionHistory(id, username));
        model.addAttribute("canEdit", drawingService.canEdit(id, username));
        return EDITOR_VIEW;
    }

    private String runCommand(RedirectAttributes redirectAttributes, String successMessage,
                              String errorFallback, String redirect, Runnable command) {
        try {
            command.run();
            redirectAttributes.addFlashAttribute("message", successMessage);
        } catch (DrawingException exception) {
            redirectAttributes.addFlashAttribute("error", exception.getMessage());
        } catch (DataIntegrityViolationException exception) {
            redirectAttributes.addFlashAttribute("error", errorFallback);
        }
        return redirect;
    }
}
