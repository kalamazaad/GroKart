package soaproject.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import soaproject.model.User;
import soaproject.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

	@Mock
	private UserRepository userRepository;

	@InjectMocks
	private UserService userService;

	@Test
	@DisplayName("getAllUsers: Returns list of users")
	void testGetAllUsers() {
		User u1 = new User();
		u1.setUserId(1L);
		u1.setName("Alice");

		User u2 = new User();
		u2.setUserId(2L);
		u2.setName("Bob");

		when(userRepository.findAll()).thenReturn(List.of(u1, u2));

		List<User> users = userService.getAllUsers();
		assertEquals(2, users.size());
		assertEquals("Alice", users.get(0).getName());
	}

	@Test
	@DisplayName("getUserById: Found existing user")
	void testGetUserById_Found() {
		User u = new User();
		u.setUserId(1L);
		u.setName("Alice");

		when(userRepository.findById(1L)).thenReturn(Optional.of(u));

		Object result = userService.getUserById(1L);
		assertTrue(result instanceof User);
		assertEquals("Alice", ((User) result).getName());
	}

	@Test
	@DisplayName("getUserById: User not found returns error map")
	void testGetUserById_NotFound() {
		when(userRepository.findById(99L)).thenReturn(Optional.empty());

		Object result = userService.getUserById(99L);
		assertTrue(result instanceof Map);
		@SuppressWarnings("unchecked")
		Map<String, Object> map = (Map<String, Object>) result;
		assertEquals("error", map.get("status"));
		assertEquals("User 99 not found", map.get("message"));
	}
}
