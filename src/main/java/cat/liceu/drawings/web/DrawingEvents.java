package cat.liceu.drawings.web;

import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class DrawingEvents {
    private final Map<String, Set<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseEmitter subscribe(String drawingId) {
        SseEmitter emitter = new SseEmitter(0L);
        emitters.compute(drawingId, (key, clients) -> {
            Set<SseEmitter> subscribers = clients == null ? ConcurrentHashMap.newKeySet() : clients;
            subscribers.add(emitter);
            return subscribers;
        });
        emitter.onCompletion(() -> remove(drawingId, emitter));
        emitter.onTimeout(() -> remove(drawingId, emitter));
        emitter.onError(error -> remove(drawingId, emitter));
        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException | IllegalStateException exception) {
            remove(drawingId, emitter);
        }
        return emitter;
    }

    public void publish(String drawingId, int versionNumber) {
        Set<SseEmitter> clients = emitters.get(drawingId);
        if (clients == null) {
            return;
        }
        for (SseEmitter emitter : clients) {
            try {
                emitter.send(SseEmitter.event().name("drawing-updated").data(versionNumber));
            } catch (IOException | IllegalStateException exception) {
                remove(drawingId, emitter);
            }
        }
    }

    @Scheduled(fixedRate = 15_000)
    public void heartbeat() {
        emitters.forEach((drawingId, clients) -> clients.forEach(emitter -> {
            try {
                emitter.send(SseEmitter.event().comment("keepalive"));
            } catch (IOException | IllegalStateException exception) {
                remove(drawingId, emitter);
            }
        }));
    }

    private void remove(String drawingId, SseEmitter emitter) {
        emitters.computeIfPresent(drawingId, (key, clients) -> {
            clients.remove(emitter);
            return clients.isEmpty() ? null : clients;
        });
    }
}
