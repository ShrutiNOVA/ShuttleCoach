package com.badminton.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

@SpringBootTest(properties = {
		"spring.datasource.url=jdbc:h2:mem:shuttlecoach-test;DB_CLOSE_DELAY=-1",
		"spring.datasource.username=sa",
		"spring.datasource.password=",
		"spring.datasource.driver-class-name=org.h2.Driver",
		"spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
		"SUPABASE_URL=https://test-project.supabase.co",
		"SUPABASE_JWT_ISSUER=https://test-project.supabase.co/auth/v1"
})
@Import(BadmintonBackendApplicationTests.TestJwtConfiguration.class)
class BadmintonBackendApplicationTests {

	@Test
	void contextLoads() {
	}

	@TestConfiguration
	static class TestJwtConfiguration {
		@Bean
		@Primary
		JwtDecoder testJwtDecoder() {
			return token -> {
				throw new JwtException("JWT decoding is not configured in the context-load test");
			};
		}
	}
}
