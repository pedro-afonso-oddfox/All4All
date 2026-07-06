package org.oneforall;

import org.oneforall.domain.Application;
import org.oneforall.domain.Crisis;
import org.oneforall.domain.Deployment;
import org.oneforall.domain.Donation;
import org.oneforall.domain.HelpRequest;
import org.oneforall.domain.Provider;
import org.oneforall.domain.Resource;
import org.oneforall.domain.Team;
import org.oneforall.domain.User;
import org.oneforall.domain.enums.ApplicationStatus;
import org.oneforall.domain.enums.CrisisStatus;
import org.oneforall.domain.enums.CrisisType;
import org.oneforall.domain.enums.DonationStatus;
import org.oneforall.domain.enums.DonationType;
import org.oneforall.domain.enums.NeedCategory;
import org.oneforall.domain.enums.RequestStatus;
import org.oneforall.domain.enums.ResourceCategory;
import org.oneforall.domain.enums.Role;
import org.oneforall.domain.enums.Severity;
import org.oneforall.domain.enums.TeamStatus;
import org.oneforall.domain.enums.Urgency;
import org.oneforall.repository.ApplicationRepository;
import org.oneforall.repository.CrisisRepository;
import org.oneforall.repository.DeploymentRepository;
import org.oneforall.repository.DonationRepository;
import org.oneforall.repository.HelpRequestRepository;
import org.oneforall.repository.ProviderRepository;
import org.oneforall.repository.ResourceRepository;
import org.oneforall.repository.TeamRepository;
import org.oneforall.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

@Component
@Profile("dev")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    @Value("${allforall.seed:false}")
    private boolean seed;

    @Value("${allforall.email.dev-recipient:}")
    private String devEmail;

    private final UserRepository userRepo;
    private final CrisisRepository crisisRepo;
    private final HelpRequestRepository helpRequestRepo;
    private final ProviderRepository providerRepo;
    private final ResourceRepository resourceRepo;
    private final TeamRepository teamRepo;
    private final ApplicationRepository applicationRepo;
    private final DeploymentRepository deploymentRepo;
    private final DonationRepository donationRepo;
    private final PasswordEncoder encoder;

    public DataSeeder(UserRepository userRepo, CrisisRepository crisisRepo,
                      HelpRequestRepository helpRequestRepo, ProviderRepository providerRepo,
                      ResourceRepository resourceRepo, TeamRepository teamRepo,
                      ApplicationRepository applicationRepo, DeploymentRepository deploymentRepo,
                      DonationRepository donationRepo, PasswordEncoder encoder) {
        this.userRepo = userRepo;
        this.crisisRepo = crisisRepo;
        this.helpRequestRepo = helpRequestRepo;
        this.providerRepo = providerRepo;
        this.resourceRepo = resourceRepo;
        this.teamRepo = teamRepo;
        this.applicationRepo = applicationRepo;
        this.deploymentRepo = deploymentRepo;
        this.donationRepo = donationRepo;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seed || userRepo.count() > 0) return;
        log.info("Seeding sample data...");

        // ── Users ───────────────────────────────────────────────────────────
        user("admin@alfforall.help", "Admin User", Role.ADMIN);
        User coordinator = user("coord@alfforall.help", "Sarah Coordinator", Role.COORDINATOR);
        User providerUser1 = user("drjones@medrelief.org", "Dr. Alice Jones", Role.PROVIDER);
        User providerUser2 = user("rescue@team.org", "Bob Rescue", Role.PROVIDER);
        User requester = user("requester@ngo.org", "NGO Field Manager", Role.REQUESTER);
        User donor = user("donor@generous.org", "Generous Donor", Role.DONOR);

        // ── Dev provider (survives restarts — log in at any time with password123) ──
        String devProviderEmail = (devEmail != null && !devEmail.isBlank()) ? devEmail : "dev@alfforall.help";
        User devUser = user(devProviderEmail, "Dev Provider", Role.PROVIDER);
        provider(devUser, "Dev Provider",
                Set.of(NeedCategory.MEDICAL, NeedCategory.LOGISTICS),
                Set.of("First Aid", "Medical", "Logistics", "Coordination"),
                1, true, "Lisbon, Portugal", "Local dev account — always available after restart.");

        // ── Crises ──────────────────────────────────────────────────────────
        Crisis earthquake = crisis("Morocco Earthquake 2023", CrisisType.NATURAL_DISASTER,
                Severity.CRITICAL, "Morocco", 30.9, -7.1,
                "7.2-magnitude earthquake in Al Haouz province; 50,000+ displaced.",
                LocalDate.of(2023, 9, 8));

        Crisis conflict = crisis("Sudan Civil Conflict", CrisisType.WAR,
                Severity.HIGH, "Sudan", 15.5, 32.5,
                "Ongoing armed conflict causing widespread displacement and humanitarian crisis.",
                LocalDate.of(2023, 4, 15));

        Crisis outbreak = crisis("Cholera Outbreak — Haiti", CrisisType.DISEASE_OUTBREAK,
                Severity.MODERATE, "Haiti", 18.9, -72.3,
                "Cholera cases surging in Port-au-Prince following infrastructure collapse.",
                LocalDate.of(2023, 10, 1));

        crisis("Gaza Humanitarian Crisis", CrisisType.WAR,
                Severity.CRITICAL, "Gaza, Palestine", 31.5, 34.5,
                "Severe humanitarian emergency with acute shortages of food, water, medicine and fuel. Hospitals overwhelmed.",
                LocalDate.of(2023, 10, 7));

        crisis("Libya Floods 2023", CrisisType.NATURAL_DISASTER,
                Severity.CRITICAL, "Derna, Libya", 32.7, 22.6,
                "Catastrophic flooding destroyed large parts of Derna; thousands killed, tens of thousands displaced.",
                LocalDate.of(2023, 9, 10));

        crisis("Afghanistan Food Crisis", CrisisType.FAMINE,
                Severity.CRITICAL, "Afghanistan", 33.9, 67.7,
                "Over 20 million people facing acute food insecurity following economic collapse and drought.",
                LocalDate.of(2021, 8, 15));

        crisis("Horn of Africa Drought & Famine", CrisisType.FAMINE,
                Severity.HIGH, "Somalia, Ethiopia, Kenya", 2.0, 41.0,
                "Prolonged drought driving millions into emergency levels of food insecurity across the Horn of Africa.",
                LocalDate.of(2022, 1, 1));

        crisis("Myanmar Civil Conflict", CrisisType.WAR,
                Severity.HIGH, "Myanmar", 19.7, 96.0,
                "Ongoing conflict following 2021 military coup; 2+ million internally displaced.",
                LocalDate.of(2021, 2, 1));

        crisis("Ukraine War — Humanitarian Response", CrisisType.WAR,
                Severity.HIGH, "Ukraine", 49.0, 32.0,
                "Large-scale displacement and infrastructure destruction requiring sustained humanitarian presence.",
                LocalDate.of(2022, 2, 24));

        crisis("Turkiye-Syria Earthquake 2023", CrisisType.NATURAL_DISASTER,
                Severity.HIGH, "Turkiye, Syria", 37.1, 37.0,
                "Twin earthquakes caused catastrophic damage across southern Turkiye and northern Syria; recovery ongoing.",
                LocalDate.of(2023, 2, 6));

        crisis("South Sudan Flooding", CrisisType.NATURAL_DISASTER,
                Severity.HIGH, "South Sudan", 6.9, 31.3,
                "Annual flooding worsened by climate change displacing hundreds of thousands and destroying crops.",
                LocalDate.of(2023, 7, 1));

        crisis("Yemen Conflict & Hunger Crisis", CrisisType.WAR,
                Severity.CRITICAL, "Yemen", 15.5, 48.5,
                "Decade-long conflict has created the world's worst humanitarian crisis; 21 million people in need.",
                LocalDate.of(2015, 3, 26));

        crisis("DR Congo — Eastern Conflict", CrisisType.WAR,
                Severity.HIGH, "Eastern DRC, Congo", -1.5, 29.2,
                "Armed group activity in eastern DRC driving mass displacement and blocking humanitarian access.",
                LocalDate.of(2022, 3, 1));

        crisis("Pakistan Floods 2022", CrisisType.NATURAL_DISASTER,
                Severity.HIGH, "Pakistan", 30.3, 69.3,
                "Record monsoon flooding submerged a third of Pakistan; recovery and rebuilding still ongoing.",
                LocalDate.of(2022, 6, 14));

        // ── Help Requests ────────────────────────────────────────────────────
        HelpRequest medRequest = helpRequest(earthquake, requester,
                "Emergency Medical Teams Needed — Atlas Mountains",
                NeedCategory.MEDICAL, Urgency.CRITICAL, 3,
                "Need trauma surgeons and emergency nurses for field hospitals in remote villages.",
                Set.of("trauma_surgery", "emergency_medicine", "field_triage"), "Al Haouz, Morocco");

        HelpRequest rescueRequest = helpRequest(earthquake, requester,
                "Search & Rescue Teams — Collapsed Buildings",
                NeedCategory.RESCUE, Urgency.HIGH, 5,
                "Multiple buildings collapsed. USAR teams needed with detection equipment.",
                Set.of("urban_search_rescue", "structural_assessment", "rope_rescue"), "Marrakech, Morocco");

        HelpRequest logisticsRequest = helpRequest(conflict, requester,
                "Logistics Coordinators for Aid Convoy",
                NeedCategory.LOGISTICS, Urgency.HIGH, 2,
                "Coordinating aid convoys to Khartoum. Requires knowledge of conflict zone logistics.",
                Set.of("convoy_coordination", "conflict_zone_logistics"), "Khartoum, Sudan");

        helpRequest(outbreak, requester,
                "Water Sanitation Engineers — Cholera Response",
                NeedCategory.WATER_SANITATION, Urgency.CRITICAL, 4,
                "Urgent need for WASH engineers to install water purification systems.",
                Set.of("wash_engineering", "water_treatment", "community_hygiene"), "Port-au-Prince, Haiti");

        // ── Providers ────────────────────────────────────────────────────────
        Provider doctor = provider(providerUser1, "MedRelief International",
                Set.of(NeedCategory.MEDICAL, NeedCategory.PSYCHOSOCIAL),
                Set.of("trauma_surgery", "emergency_medicine", "field_triage", "psychosocial_support"),
                5, true, "Geneva, Switzerland", "Experienced field medical team with 15+ years in disaster response.");

        Provider rescueTeam = provider(providerUser2, "GlobalRescue USAR",
                Set.of(NeedCategory.RESCUE, NeedCategory.CONSTRUCTION),
                Set.of("urban_search_rescue", "structural_assessment", "rope_rescue", "heavy_rescue"),
                12, true, "Vienna, Austria", "INSARAG-certified urban search and rescue team.");

        // ── Resources ────────────────────────────────────────────────────────
        resource("Field Hospital Kit (50-bed)", ResourceCategory.MEDICAL_EQUIPMENT, 3, 2,
                "kit", doctor, true, "Geneva, Switzerland",
                "Complete 50-bed inflatable field hospital with surgical unit.");
        resource("Emergency Medicine Cache", ResourceCategory.MEDICINE, 100, 80,
                "units", doctor, true, "Geneva, Switzerland",
                "WHO essential medicines for disaster response.");
        resource("Water Purification Units", ResourceCategory.WATER, 20, 15,
                "units", null, true, "Port-au-Prince, Haiti",
                "Portable water purification systems, 500L/hr capacity.");
        resource("4x4 Relief Vehicles", ResourceCategory.VEHICLE, 8, 6,
                "vehicles", null, true, "Marrakech, Morocco",
                "All-terrain vehicles for mountain access.");
        resource("Emergency Food Rations", ResourceCategory.FOOD, 5000, 4000,
                "rations", null, true, "Casablanca, Morocco",
                "High-energy emergency food rations, 72-hour supply per unit.");
        resource("Emergency Shelter Kits", ResourceCategory.SHELTER, 500, 450,
                "kits", null, true, "Marrakech, Morocco",
                "Family shelter kit: tarpaulin, rope, pegs for 6 people.");
        resource("Satellite Communication Sets", ResourceCategory.COMMUNICATION_GEAR, 15, 12,
                "sets", null, true, "Geneva, Switzerland",
                "VSAT satellite terminals for field coordination.");
        resource("Portable Power Generators", ResourceCategory.POWER_GENERATOR, 10, 8,
                "units", null, true, "Marrakech, Morocco",
                "5kW diesel generators for field hospitals and coordination hubs.");

        // ── Teams ─────────────────────────────────────────────────────────
        Team medTeam = team("Alpha Medical Team", coordinator, earthquake, TeamStatus.DEPLOYED,
                "Deployed to Al Haouz. Operational at field hospital in Amizmiz.");

        // ── Applications ──────────────────────────────────────────────────
        application(medRequest, doctor, ApplicationStatus.ACCEPTED,
                "We can deploy a 5-person medical team within 48 hours. We have full trauma capability.", 5);
        application(rescueRequest, rescueTeam, ApplicationStatus.ACCEPTED,
                "USAR team of 12 ready for immediate deployment with detection dogs and equipment.", 12);
        application(logisticsRequest, rescueTeam, ApplicationStatus.SUBMITTED,
                "We have convoy coordination experience from Yemen and Syria.", 2);

        // ── Deployments ───────────────────────────────────────────────────
        deployment(medRequest, doctor, medTeam);
        deployment(rescueRequest, rescueTeam, null);

        // ── Donations ─────────────────────────────────────────────────────
        donation(donor, DonationType.MONETARY, DonationStatus.RECEIVED,
                new BigDecimal("50000"), "USD", null, null, 0, null,
                earthquake, null, "Emergency earthquake relief fund");
        donation(donor, DonationType.MONETARY, DonationStatus.PLEDGED,
                new BigDecimal("15000"), "USD", null, null, 0, null,
                outbreak, null, "Cholera response — WASH equipment");
        donation(donor, DonationType.GOODS, DonationStatus.ALLOCATED,
                null, null, "Emergency Food Rations", ResourceCategory.FOOD, 1000, "rations",
                earthquake, null, "High-energy rations for displaced families");

        log.info("Seeding complete — {} users, {} crises, {} help requests",
                userRepo.count(), crisisRepo.count(), helpRequestRepo.count());
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private User user(String email, String fullName, Role role) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(encoder.encode("password123"));
        u.setFullName(fullName);
        u.setRole(role);
        u.setEmailVerified(true); // seed accounts are pre-verified
        return userRepo.save(u);
    }

    private Crisis crisis(String name, CrisisType type, Severity severity, String location,
                          double lat, double lon, String description, LocalDate startedOn) {
        Crisis c = new Crisis();
        c.setName(name);
        c.setType(type);
        c.setSeverity(severity);
        c.setStatus(CrisisStatus.ACTIVE);
        c.setLocation(location);
        c.setLatitude(lat);
        c.setLongitude(lon);
        c.setDescription(description);
        c.setStartedOn(startedOn);
        return crisisRepo.save(c);
    }

    private HelpRequest helpRequest(Crisis crisis, User requester, String title,
                                    NeedCategory category, Urgency urgency, int quantity,
                                    String description, Set<String> skills, String location) {
        HelpRequest hr = new HelpRequest();
        hr.setCrisis(crisis);
        hr.setRequester(requester);
        hr.setTitle(title);
        hr.setCategory(category);
        hr.setUrgency(urgency);
        hr.setStatus(RequestStatus.OPEN);
        hr.setQuantityNeeded(quantity);
        hr.setDescription(description);
        hr.setRequiredSkills(skills);
        hr.setLocation(location);
        return helpRequestRepo.save(hr);
    }

    private Provider provider(User user, String displayName, Set<NeedCategory> categories,
                              Set<String> skills, int capacity, boolean available,
                              String location, String bio) {
        Provider p = new Provider();
        p.setUser(user);
        p.setDisplayName(displayName);
        p.setCategories(categories);
        p.setSkills(skills);
        p.setCapacity(capacity);
        p.setAvailable(available);
        p.setLocation(location);
        p.setBio(bio);
        p.setRatingAvg(4.8);
        p.setRatingCount(12);
        return providerRepo.save(p);
    }

    private Resource resource(String name, ResourceCategory category, int quantity,
                              int available, String unit, Provider owner,
                              boolean isAvailable, String location, String description) {
        Resource r = new Resource();
        r.setName(name);
        r.setCategory(category);
        r.setQuantity(quantity);
        r.setQuantityAvailable(available);
        r.setUnit(unit);
        r.setOwner(owner);
        r.setAvailable(isAvailable);
        r.setLocation(location);
        r.setDescription(description);
        return resourceRepo.save(r);
    }

    private Team team(String name, User coordinator, Crisis crisis,
                      TeamStatus status, String notes) {
        Team t = new Team();
        t.setName(name);
        t.setCoordinator(coordinator);
        t.setCrisis(crisis);
        t.setStatus(status);
        t.setNotes(notes);
        return teamRepo.save(t);
    }

    private Application application(HelpRequest hr, Provider provider,
                                    ApplicationStatus status, String message, int capacity) {
        Application a = new Application();
        a.setHelpRequest(hr);
        a.setProvider(provider);
        a.setStatus(status);
        a.setMessage(message);
        a.setProposedCapacity(capacity);
        return applicationRepo.save(a);
    }

    private Deployment deployment(HelpRequest hr, Provider provider, Team team) {
        Deployment d = new Deployment();
        d.setHelpRequest(hr);
        d.setProvider(provider);
        d.setTeam(team);
        return deploymentRepo.save(d);
    }

    private void donation(User donor, DonationType type, DonationStatus status,
                          BigDecimal amount, String currency,
                          String itemName, ResourceCategory itemCategory,
                          int quantity, String unit,
                          Crisis crisis, HelpRequest helpRequest, String note) {
        Donation d = new Donation();
        d.setDonor(donor);
        d.setType(type);
        d.setStatus(status);
        d.setAmount(amount);
        d.setCurrency(currency);
        d.setItemName(itemName);
        d.setItemCategory(itemCategory);
        if (quantity > 0) d.setQuantity(quantity);
        d.setUnit(unit);
        d.setCrisis(crisis);
        d.setHelpRequest(helpRequest);
        d.setNote(note);
        donationRepo.save(d);
    }
}
