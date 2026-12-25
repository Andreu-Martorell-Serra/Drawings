package cat.liceu.drawings.web;

import org.springframework.stereotype.Service;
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
        emitters.computeIfAbsent(drawingId, key -> ConcurrentHashMap.newKeySet()).add(emitter);
        emitter.onCompletion(() -> remove(drawingId, emitter));
        emitter.onTimeout(() -> remove(drawingId, emitter));
        emitter.onError(error -> remove(drawingId, emitter));
        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException | IllegalStateException ignored) {
            remove(drawingId, emitter);
        }
        return emitter;
    }

    public void publish(String drawingId) {
        Set<SseEmitter> clients = emitters.get(drawingId);
        if (clients == null) {
            return;
        }
        for (SseEmitter emitter : clients) {
            try {
                emitter.send(SseEmitter.event().name("drawing-updated").data("updated"));
            } catch (Exception exception) {
                remove(drawingId, emitter);
            }
        }
    }

    private void remove(String drawingId, SseEmitter emitter) {
        Set<SseEmitter> clients = emitters.get(drawingId);
        if (clients != null) {
            clients.remove(emitter);
            if (clients.isEmpty()) {
                emitters.remove(drawingId, clients);
            }
        }
    }
}
