package soaproject.service;

import java.util.HashMap;
import java.util.Map;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import soaproject.model.User;
import soaproject.repository.UserRepository;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

	public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
	}

	public Object register(String name, String email, String password, String role) {
		Map<String, Object> response = new HashMap<>();
		try {
			if (userRepository.existsByEmail(email)) {
				throw new IllegalStateException("Email already registered");
			}

			User user = new User();
			user.setName(name);
			user.setEmail(email);
			user.setPassword(passwordEncoder.encode(password));
			user.setRole(role.toUpperCase());
			userRepository.save(user);

			response.put("status", "success");
			response.put("message", "User registered successfully");
			response.put("userId", user.getUserId());
		} catch (Exception e) {
			response.put("status", "error");
			response.put("message", e.getMessage());
		}
		return response;
	}

	public Object login(String email, String password) {
		Map<String, Object> response = new HashMap<>();
		try {
			User user = userRepository.findByEmail(email);
			if (user == null || !passwordEncoder.matches(password, user.getPassword())) {
				throw new IllegalStateException("Invalid credentials");
			}

			String token = jwtService.generateToken(user.getUserId(), user.getEmail(), user.getRole());

			response.put("status", "success");
			response.put("token", token);
			response.put("userId", user.getUserId());
			response.put("role", user.getRole());
		} catch (Exception e) {
			response.put("status", "error");
			response.put("message", e.getMessage());
		}
		return response;
	}
}
