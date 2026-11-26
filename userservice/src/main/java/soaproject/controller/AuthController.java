package soaproject.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import soaproject.service.AuthService;

@RestController
@RequestMapping("/auth")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}

	// { "name": "...", "email": "...", "password": "...", "role": "CUSTOMER" | "ADMIN" }
	@PostMapping("/register")
	public Object register(@RequestBody Map<String, Object> data) {
		String name = data.get("name").toString();
		String email = data.get("email").toString();
		String password = data.get("password").toString();
		String role = data.getOrDefault("role", "CUSTOMER").toString();
		return authService.register(name, email, password, role);
	}

	// { "email": "...", "password": "..." } -> { token, userId, role }
	@PostMapping("/login")
	public Object login(@RequestBody Map<String, Object> data) {
		String email = data.get("email").toString();
		String password = data.get("password").toString();
		return authService.login(email, password);
	}
}
