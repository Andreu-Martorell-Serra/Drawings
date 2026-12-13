package cat.liceu.drawings.exception;

/**
 * Raised when a drawing operation cannot be completed for the current user.
 * The message is safe to show directly in the interface.
 */
public class DrawingException extends RuntimeException {

    public DrawingException(String message) {
        super(message);
    }
}
