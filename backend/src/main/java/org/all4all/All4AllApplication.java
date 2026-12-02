package org.all4all;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Entry point for the AllForAll backend — an Upwork-style marketplace for crisis response.
 * Coordinates needs, providers, teams, deployments and donations across a crisis.
 */
@SpringBootApplication
@EnableAsync
@EnableScheduling
public class All4AllApplication {

    public static void main(String[] args) {
        SpringApplication.run(All4AllApplication.class, args);
    }
}
