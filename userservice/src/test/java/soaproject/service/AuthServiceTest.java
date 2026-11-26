package soaproject.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import soaproject.model.User;
import soaproject.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	@Mock
	private UserRepository userRepository;

	@Mock
	private PasswordEncoder passwordEncoder;

	@Mock
	private JwtService jwtService;

	@InjectMocks
	private AuthService authService;

	private User sampleUser;

	@BeforeEach
	void setUp() {
		sampleUser = new User();
		sampleUser.setUserId(1L);
		sampleUser.setName("John Doe");
		sampleUser.setEmail("john@freshcart.com");
		sampleUser.setPassword("encodedPassword123");
		sampleUser.setRole("CUSTOMER");
	}

	@Test
	@DisplayName("Register: Successfully register a new user")
	void testRegister_Success() {
		when(userRepository.existsByEmail("john@freshcart.com")).thenReturn(false);
		when(passwordEncoder.encode("Password123!")).thenReturn("encodedPassword123");
		when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
			User u = invocation.getArgument(0);
			u.setUserId(1L);
			return u;
		});

		Object result = authService.register("John Doe", "john@freshcart.com", "Password123!", "CUSTOMER");

		assertNotNull(result);
		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("success", map.get("status"));
		assertEquals("User registered successfully", map.get("message"));
		assertEquals(1L, map.get("userId"));

		verify(userRepository, times(1)).save(any(User.class));
	}

	@Test
	@DisplayName("Register: Duplicate email should return error")
	void testRegister_DuplicateEmail() {
		when(userRepository.existsByEmail("john@freshcart.com")).thenReturn(true);

		Object result = authService.register("John Doe", "john@freshcart.com", "Password123!", "CUSTOMER");

		assertNotNull(result);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("Email already registered", map.get("message"));

		verify(userRepository, never()).save(any(User.class));
	}

	@Test
	@DisplayName("Login: Success with valid credentials")
	void testLogin_Success() {
		when(userRepository.findByEmail("john@freshcart.com")).thenReturn(sampleUser);
		when(passwordEncoder.matches("Password123!", "encodedPassword123")).thenReturn(true);
		when(jwtService.generateToken(1L, "john@freshcart.com", "CUSTOMER")).thenReturn("mock.jwt.token");

		Object result = authService.login("john@freshcart.com", "Password123!");

		assertNotNull(result);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("success", map.get("status"));
		assertEquals("mock.jwt.token", map.get("token"));
		assertEquals(1L, map.get("userId"));
		assertEquals("CUSTOMER", map.get("role"));
	}

	@Test
	@DisplayName("Login: Fails when user not found")
	void testLogin_UserNotFound() {
		when(userRepository.findByEmail("nonexistent@freshcart.com")).thenReturn(null);

		Object result = authService.login("nonexistent@freshcart.com", "Password123!");

		assertNotNull(result);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("Invalid credentials", map.get("message"));
	}

	@Test
	@DisplayName("Login: Fails when password does not match")
	void testLogin_WrongPassword() {
		when(userRepository.findByEmail("john@freshcart.com")).thenReturn(sampleUser);
		when(passwordEncoder.matches("WrongPassword", "encodedPassword123")).thenReturn(false);

		Object result = authService.login("john@freshcart.com", "WrongPassword");

		assertNotNull(result);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("Invalid credentials", map.get("message"));
	}
}
