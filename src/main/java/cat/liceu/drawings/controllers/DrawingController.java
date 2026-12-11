package cat.liceu.drawings.controllers;

import cat.liceu.drawings.dto.DrawingDTO;
import cat.liceu.drawings.models.Drawing;
import cat.liceu.drawings.service.DrawingService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/drawings")
public class DrawingController {

    @Autowired
    private DrawingService drawingService;

    private String getUsername(HttpSession session) {
        return (String) session.getAttribute("username");
    }

    @GetMapping("/editor")
    public String editor(@RequestParam(required = false) String id, HttpSession session, Model model) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        model.addAttribute("username", username);
        model.addAttribute("canEdit", true);

        if (id != null) {
            Drawing drawing = drawingService.getDrawingById(id, username);
            if (drawing == null) return "redirect:/drawings/history";

            model.addAttribute("drawing", drawing);
            model.addAttribute("versions", drawingService.getVersionHistory(id, username));
            model.addAttribute("canEdit", drawingService.canEdit(id, username));
        }

        return "editor";
    }

    @GetMapping("/bin")
    public String bin(HttpSession session, Model model) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        model.addAttribute("username", username);
        model.addAttribute("trashDrawings", drawingService.getTrashDrawings(username));
        return "bin";
    }

    @GetMapping("/history")
    public String history(HttpSession session, Model model) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        model.addAttribute("username", username);
        model.addAttribute("myDrawings", drawingService.getMyDrawings(username));
        model.addAttribute("sharedUsersByDrawing", drawingService.getSharedUsersByOwner(username));
        model.addAttribute("othersDrawings", drawingService.getOthersDrawings(username));
        return "history";
    }

    @PostMapping("/save")
    @ResponseBody
    public Drawing saveDrawing(@RequestBody DrawingDTO req, HttpSession session) {
        String username = getUsername(session);
        if (username == null) return null;

        return drawingService.saveDrawing(req.getId(), req.getName(), username,
                req.getFigures(), req.getWidth(), req.getHeight());
    }

    @PostMapping("/visibility")
    public String changeVisibility(@RequestParam String id, @RequestParam(defaultValue = "false") boolean isPublic,
                                   HttpSession session, RedirectAttributes ra) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        try {
            drawingService.setVisibility(id, username, isPublic);
            ra.addFlashAttribute("message", "La visibilitat del dibuix s'ha actualitzat.");
        } catch (IllegalArgumentException e) {
            ra.addFlashAttribute("error", e.getMessage());
        }
        return "redirect:/drawings/history";
    }

    @PostMapping("/share")
    public String shareDrawing(@RequestParam String id, @RequestParam(required = false) String username,
                               @RequestParam(required = false) String permission,
                               HttpSession session, RedirectAttributes ra) {
        String ownerUsername = getUsername(session);
        if (ownerUsername == null) return "redirect:/login";

        try {
            drawingService.shareDrawing(id, ownerUsername, username, permission);
            ra.addFlashAttribute("message", "S'ha actualitzat l'accés al dibuix.");
        } catch (IllegalArgumentException e) {
            ra.addFlashAttribute("error", e.getMessage());
        } catch (DataIntegrityViolationException e) {
            ra.addFlashAttribute("error", "No s'ha pogut compartir el dibuix amb aquest usuari.");
        }
        return "redirect:/drawings/history";
    }

    @PostMapping("/revoke-share")
    public String revokeShare(@RequestParam String id, @RequestParam(required = false) String username,
                              HttpSession session, RedirectAttributes ra) {
        String ownerUsername = getUsername(session);
        if (ownerUsername == null) return "redirect:/login";

        try {
            drawingService.revokeShare(id, ownerUsername, username);
            ra.addFlashAttribute("message", "S'ha revocat l'accés al dibuix.");
        } catch (IllegalArgumentException e) {
            ra.addFlashAttribute("error", e.getMessage());
        }
        return "redirect:/drawings/history";
    }

    @PostMapping("/copy")
    public String copyDrawing(@RequestParam String id, HttpSession session, RedirectAttributes ra) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        try {
            drawingService.copyDrawing(id, username);
            ra.addFlashAttribute("message", "S'ha creat una còpia del dibuix.");
        } catch (IllegalArgumentException e) {
            ra.addFlashAttribute("error", e.getMessage());
        }
        return "redirect:/drawings/history";
    }

    @PostMapping("/delete")
    public String deleteDrawing(@RequestParam String id, HttpSession session) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        drawingService.deleteDrawing(id, username);
        return "redirect:/drawings/history";
    }

    @PostMapping("/restore")
    public String restoreDrawing(@RequestParam String id, HttpSession session) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        drawingService.restoreDrawing(id, username);
        return "redirect:/drawings/bin";
    }

    @PostMapping("/delete-permanently")
    public String deletePermanently(@RequestParam String id, HttpSession session) {
        String username = getUsername(session);
        if (username == null) return "redirect:/login";

        drawingService.deletePermanently(id, username);
        return "redirect:/drawings/bin";
    }
}