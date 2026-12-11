package cat.liceu.drawings.form;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class RegisterForm {

    @NotBlank(message = "Name is required.")
    @Size(max = 50, message = "Name cannot exceed 50 characters.")
    private String name;

    @NotBlank(message = "Username is required.")
    @Size(min = 2, max = 10, message = "Username must be between 2 and 10 characters.")
    private String username;

    @NotBlank(message = "Password is required.")
    @Size(min = 5, max = 20, message = "Password must be between 5 and 20 characters.")
    private String password;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}