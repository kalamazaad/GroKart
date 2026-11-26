package soaproject.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import soaproject.model.User;
import soaproject.service.UserService;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {

	private MockMvc mockMvc;

	@Mock
	private UserService userService;

	@InjectMocks
	private UserController userController;

	@BeforeEach
	void setUp() {
		mockMvc = MockMvcBuilders.standaloneSetup(userController).build();
	}

	@Test
	@DisplayName("GET /users: Returns list of all users")
	void testGetAllUsers() throws Exception {
		User u1 = new User();
		u1.setUserId(1L);
		u1.setName("Admin User");
		u1.setEmail("admin@freshcart.com");
		u1.setRole("ADMIN");

		when(userService.getAllUsers()).thenReturn(List.of(u1));

		mockMvc.perform(get("/users"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].name").value("Admin User"))
				.andExpect(jsonPath("$[0].email").value("admin@freshcart.com"))
				.andExpect(jsonPath("$[0].role").value("ADMIN"));
	}

	@Test
	@DisplayName("GET /users/{id}: Returns user details by ID")
	void testGetUserById_Found() throws Exception {
		User u = new User();
		u.setUserId(1L);
		u.setName("Admin User");
		u.setEmail("admin@freshcart.com");

		when(userService.getUserById(1L)).thenReturn(u);

		mockMvc.perform(get("/users/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.userId").value(1))
				.andExpect(jsonPath("$.name").value("Admin User"));
	}

	@Test
	@DisplayName("GET /users/{id}: Returns error if user does not exist")
	void testGetUserById_NotFound() throws Exception {
		Map<String, Object> resp = Map.of(
				"status", "error",
				"message", "User 99 not found"
		);
		when(userService.getUserById(99L)).thenReturn(resp);

		mockMvc.perform(get("/users/99"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("error"))
				.andExpect(jsonPath("$.message").value("User 99 not found"));
	}
}
