package freshcart.notification.config;

import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;

import io.jsonwebtoken.Claims;
import freshcart.notification.service.JwtValidationService;

@Configuration
public class SecurityConfig {

	private final JwtValidationService jwtValidationService;

	public SecurityConfig(JwtValidationService jwtValidationService) {
		this.jwtValidationService = jwtValidationService;
	}

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http.csrf(csrf -> csrf.disable())
			.authorizeHttpRequests(auth -> auth
					// Internal automated triggers from inventory service
					.requestMatchers(HttpMethod.POST, "/notifications/trigger-low-stock", "/notifications/trigger-restocked")
					.permitAll()

					// Customer "Notify me when in stock" subscription
					.requestMatchers(HttpMethod.POST, "/notifications/subscribe").authenticated()
					.requestMatchers(HttpMethod.GET, "/notifications/subscriptions/my").authenticated()

					// Admin alert dashboard & actions
					.requestMatchers(HttpMethod.GET, "/notifications", "/notifications/active").hasRole("ADMIN")
					.requestMatchers(HttpMethod.PUT, "/notifications/*/acknowledge").hasRole("ADMIN")
					.requestMatchers(HttpMethod.DELETE, "/notifications/**").hasRole("ADMIN")

					.anyRequest().authenticated()
			).oauth2ResourceServer(oauth -> oauth
					.jwt(jwt -> jwt.decoder(decoder()).jwtAuthenticationConverter(jwtAuthConverter()))
			);

		return http.build();
	}

	@Bean
	JwtDecoder decoder() {
		return token -> {
			Claims claims = jwtValidationService.validateToken(token);
			return new Jwt(
					token,
					claims.getIssuedAt().toInstant(),
					claims.getExpiration().toInstant(),
					Map.of("alg", "HS256"),
					claims
			);
		};
	}

	@Bean
	JwtAuthenticationConverter jwtAuthConverter() {
		JwtGrantedAuthoritiesConverter authoritiesConverter = new JwtGrantedAuthoritiesConverter();
		authoritiesConverter.setAuthoritiesClaimName("role");
		authoritiesConverter.setAuthorityPrefix("ROLE_");

		JwtAuthenticationConverter authConverter = new JwtAuthenticationConverter();
		authConverter.setPrincipalClaimName("email");
		authConverter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);

		return authConverter;
	}
}
