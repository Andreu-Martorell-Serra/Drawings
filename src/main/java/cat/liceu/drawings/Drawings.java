package cat.liceu.drawings;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class Drawings {
    static void main(String[] args) {
        SpringApplication.run(Drawings.class, args);
    }
}