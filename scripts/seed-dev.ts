import { userRepository } from "../packages/db/src/repositories.ts";

async function main() {
  console.log("Seeding demo user via repository...");
  const user = await userRepository.findByEmail("dev@local");
  if (!user) {
    const created = await userRepository.create({
      id: "000000000000000000000001",
      email: "dev@local",
      name: "Dev User",
      passwordHash: "",
    } as any);
    console.log("Created user id:", created.id);
  } else {
    console.log("User already exists:", user.id);
  }
  console.log("Seeding complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
