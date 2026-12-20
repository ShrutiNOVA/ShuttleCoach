package com.badminton.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

import javax.sql.DataSource;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class DatabaseSchemaInspectorTest {

    @Test
    void schemaInspectionIsDisabledWithoutItsExplicitProfile() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.register(DatabaseSchemaInspector.class);
            context.refresh();

            assertFalse(context.containsBean("inspectDatabase"));
        }
    }

    @Test
    void schemaInspectionCanBeEnabledWithItsDedicatedProfile() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.getEnvironment().setActiveProfiles("schema-inspection");
            context.registerBean(DataSource.class, () -> mock(DataSource.class));
            context.register(DatabaseSchemaInspector.class);
            context.refresh();

            assertTrue(context.containsBean("inspectDatabase"));
        }
    }
}
