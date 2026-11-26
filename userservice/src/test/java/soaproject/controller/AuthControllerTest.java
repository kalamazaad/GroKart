package soaproject.controller;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import soaproject.service.AuthService;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

	private MockMvc mockMvc;

	@Mock
	private AuthService authService;

	@InjectMocks
	private AuthController authController;

	@BeforeEach
	void setUp() {
		mockMvc = MockMvcBuilders.standaloneSetup(authController).build();
	}

	@Test
	@DisplayName("POST /auth/register: Registers new user successfully")
	void testRegister_Success() throws Exception {
		Map<String, Object> resp = Map.of(
				"status", "success",
				"message", "User registered successfully",
				"userId", 1
		);
		when(authService.register("John", "john@freshcart.com", "Password123!", "CUSTOMER"))
				.thenReturn(resp);

		String requestJson = """
				{
					"name": "John",
					"email": "john@freshcart.com",
					"password": "Password123!",
					"role": "CUSTOMER"
				}
				""";

		mockMvc.perform(post("/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content(requestJson))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("success"))
				.andExpect(jsonPath("$.userId").value(1));
	}

	@Test
	@DisplayName("POST /auth/login: Successful login returns token")
	void testLogin_Success() throws Exception {
		Map<String, Object> resp = Map.of(
				"status", "success",
				"token", "eyJhbGciOiJIUzI1NiJ9.sampletoken",
				"userId", 1,
				"role", "CUSTOMER"
		);
		when(authService.login("john@freshcart.com", "Password123!"))
				.thenReturn(resp);

		String requestJson = """
				{
					"email": "john@freshcart.com",
					"password": "Password123!"
				}
				""";

		mockMvc.perform(post("/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content(requestJson))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("success"))
				.andExpect(jsonPath("$.token").value("eyJhbGciOiJIUzI1NiJ9.sampletoken"))
				.andExpect(jsonPath("$.role").value("CUSTOMER"));
	}

	@Test
	@DisplayName("POST /auth/login: Invalid credentials returns error status")
	void testLogin_Failure() throws Exception {
		Map<String, Object> resp = Map.of(
				"status", "error",
				"message", "Invalid credentials"
		);
		when(authService.login(anyString(), anyString())).thenReturn(resp);

		String requestJson = """
				{
					"email": "wrong@freshcart.com",
					"password": "WrongPassword"
				}
				""";

		mockMvc.perform(post("/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content(requestJson))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("error"))
				.andExpect(jsonPath("$.message").value("Invalid credentials"));
	}
}
