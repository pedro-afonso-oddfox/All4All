package org.all4all.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.all4all.domain.User;
import org.all4all.dto.CrisisContactDtos.ContactOrganization;
import org.all4all.dto.CrisisContactDtos.CrisisContacts;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EmailServiceTests {

    private static EmailService service(String apiKey) {
        return new EmailService(null, new ObjectMapper(), apiKey, "from@x.org", "", "", "https://x.org");
    }

    private static List<String> recipients(CrisisContacts contacts, String... selected) {
        return ReflectionTestUtils.invokeMethod(service("key"), "selectedRecipients", contacts, List.of(selected));
    }

    @Test
    void offersOnlyReachListedOrganisations() {
        CrisisContacts contacts = new CrisisContacts(List.of(
                new ContactOrganization("Org", null, null, null, "help@org.example", null, null)), null, false);

        assertThat(recipients(contacts, "Help@org.example", "victim@mail.example")).containsExactly("Help@org.example");
        assertThat(recipients(contacts, "stale@org.example")).containsExactly("help@org.example");
        assertThat(recipients(null, "ochagva@un.org", "victim@mail.example")).containsExactly("ochagva@un.org");
        assertThat(recipients(null, "victim@mail.example")).isEmpty();
    }

    @Test
    void unverifiedSendersAreBlockedOnlyWhileEmailWorks() {
        User user = new User();
        assertThatThrownBy(() -> service("key").requireVerifiedSender(user)).isInstanceOf(IllegalStateException.class);
        user.setEmailVerified(true);
        assertThatCode(() -> service("key").requireVerifiedSender(user)).doesNotThrowAnyException();
    }
}
