package pe.dadbarber.web;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import pe.dadbarber.agenda.ErrorAgenda;

/** Errores en formato ProblemDetail (RFC 9457), con el texto listo para mostrar al cliente en "detail". */
@RestControllerAdvice
public class ErroresApi {

    @ExceptionHandler(ErrorAgenda.class)
    ProblemDetail negocio(ErrorAgenda e) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(e.getEstado(), e.getMessage());
        if (!e.getCampos().isEmpty()) {
            p.setProperty("campos", e.getCampos());
        }
        return p;
    }

    /** Errores de formulario: un mensaje por campo en "campos". */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail formulario(MethodArgumentNotValidException e) {
        Map<String, String> campos = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors()
                .forEach(f -> campos.putIfAbsent(f.getField(), f.getDefaultMessage()));
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Revisa los datos marcados.");
        p.setProperty("campos", campos);
        return p;
    }

    @ExceptionHandler({MethodArgumentTypeMismatchException.class, MissingServletRequestParameterException.class,
            HttpMessageNotReadableException.class})
    ProblemDetail malFormado(Exception e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "La solicitud no es válida. Revisa la fecha, el servicio y la hora.");
    }
}
