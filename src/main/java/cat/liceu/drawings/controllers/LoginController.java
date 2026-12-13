package cat.liceu.drawings.controllers;

import cat.liceu.drawings.form.LoginForm;
import cat.liceu.drawings.form.RegisterForm;
import cat.liceu.drawings.service.LoginService;
import cat.liceu.drawings.web.SessionUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;

@Controller
public class LoginController {

    private final LoginService loginService;
    private final SessionUser sessionUser;

    public LoginController(LoginService loginService, SessionUser sessionUser) {
        this.loginService = loginService;
        this.sessionUser = sessionUser;
    }

    @GetMapping("/register")
    public String showRegister(Model model) {
        model.addAttribute("registerForm", new RegisterForm());
        return "register";
    }

    @PostMapping("/register")
    public String register(@Valid @ModelAttribute("registerForm") RegisterForm registerForm,
                           BindingResult result, Model model) {
        if (result.hasErrors()) {
            return "register";
        }

        boolean registered = loginService.register(
                registerForm.getName(),
                registerForm.getUsername(),
                registerForm.getPassword()
        );
        if (!registered) {
            model.addAttribute("message", "This username is already taken.");
            return "register";
        }

        return "redirect:/login";
    }

    @GetMapping({"/", "/login"})
    public String showLogin(HttpSession session, Model model) {
        if (sessionUser.isSignedIn(session)) {
            return "redirect:/drawings/editor";
        }

        model.addAttribute("loginForm", new LoginForm());
        return "login";
    }

    @GetMapping("/logout")
    public String redirectGetLogout() {
        return "redirect:/login";
    }

    @PostMapping("/login")
    public String login(@Valid @ModelAttribute("loginForm") LoginForm loginForm,
                        BindingResult result, Model model, HttpServletRequest request) {
        if (result.hasErrors()) {
            return "login";
        }

        String username = loginForm.getUsername();
        if (!loginService.authenticate(username, loginForm.getPassword())) {
            model.addAttribute("message", "Incorrect username or password.");
            return "login";
        }

        sessionUser.signIn(request, username);
        return "redirect:/drawings/editor";
    }

    @PostMapping("/logout")
    public String logout(HttpSession session) {
        sessionUser.signOut(session);
        return "redirect:/login";
    }
}
