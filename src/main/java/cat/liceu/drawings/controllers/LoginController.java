package cat.liceu.drawings.controllers;

import cat.liceu.drawings.form.LoginForm;
import cat.liceu.drawings.form.RegisterForm;
import cat.liceu.drawings.service.LoginService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

@Controller
public class LoginController {

    @Autowired
    LoginService loginService;

    @GetMapping("/register")
    public String register(Model model) {
        model.addAttribute("registerForm", new RegisterForm());
        return "register";
    }

    @PostMapping("/register")
    public String registerPost(@Valid @ModelAttribute("registerForm") RegisterForm registerForm,
                               BindingResult result, Model model) {

        if (result.hasErrors()) {
            return "register";
        }

        if (!loginService.registerUser(registerForm.getName(), registerForm.getUsername(), registerForm.getPassword())) {
            model.addAttribute("message", "This username is already taken.");
            return "register";
        }

        return "redirect:/login";
    }

    @GetMapping({"/", "/login"})
    public String login(HttpSession session, Model model) {

        if (session.getAttribute("username") != null) {
            return "redirect:/drawings/editor";
        }

        model.addAttribute("loginForm", new LoginForm());

        return "login";
    }

    @PostMapping("/login")
    public String loginPost(@Valid @ModelAttribute("loginForm") LoginForm loginForm,
                            BindingResult result, Model model, HttpSession session) {

        if (result.hasErrors()) {
            return "login";
        }

        String username = loginForm.getUsername();
        String password = loginForm.getPassword();

        if (loginService.checkLogin(username, password)) {
            session.setAttribute("username", username);
            return "redirect:/drawings/editor";
        }

        model.addAttribute("message", "Incorrect username or password.");

        return "login";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/login";
    }
}