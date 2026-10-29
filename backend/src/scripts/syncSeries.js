const dotenv = require("dotenv");
dotenv.config();

const connectDB = require("../config/db");
const seriesSyncService = require("../services/seriesSyncService");

const seriesData = [
  {
    id: "41c8c253-7e87-4a63-b48c-a96381101c24",
    name: "ICC World Test Championship Final 2027",
    startDate: "2027-06-09",
    endDate: "Jun 13",
    odi: 0,
    t20: 0,
    test: 1,
    squads: 0,
    matches: 1,
  },
  {
    id: "dd321613-5b40-4033-b33c-c4dee1656478",
    name: "The Ashes 2027",
    startDate: "2027-06-07",
    endDate: "Aug 02",
    odi: 0,
    t20: 0,
    test: 5,
    squads: 0,
    matches: 2,
  },
  {
    id: "f2ab1b03-3f92-42b1-b3b3-4046854cc69f",
    name: "Pakistan tour of England 2027",
    startDate: "2027-05-15",
    endDate: "May 26",
    odi: 5,
    t20: 0,
    test: 0,
    squads: 0,
    matches: 5,
  },
  {
    id: "c58c8862-0d1d-413a-88a5-bc84b11e3211",
    name: "Australia Women tour of South Africa, 2027",
    startDate: "2027-03-18",
    endDate: "Apr 11",
    odi: 3,
    t20: 3,
    test: 1,
    squads: 0,
    matches: 7,
  },
  {
    id: "4a708cd9-0b6e-4315-94cc-c665beaa4acd",
    name: "Australia vs England, 150th Anniversary One-off Test Match, 2027",
    startDate: "2027-03-11",
    endDate: "Mar 15",
    odi: 0,
    t20: 0,
    test: 1,
    squads: 0,
    matches: 1,
  },
  {
    id: "eb59e02f-5f61-40c9-9f88-5824445e62b5",
    name: "Australia vs England, 150th Anniversary One-off Test Match, 2027",
    startDate: "Mar 11",
    endDate: "Mar 15",
    odi: 0,
    t20: 0,
    test: 1,
    squads: 0,
    matches: 0,
  },
  {
    id: "f3a3b820-9aa0-4816-857b-27470804d557",
    name: "New Zealand Women tour of Australia, 2027",
    startDate: "Mar 06",
    endDate: "Mar 11",
    odi: 3,
    t20: 0,
    test: 0,
    squads: 0,
    matches: 0,
  },
  {
    id: "6489ceaf-6b96-426f-8092-4d47d0b34d9b",
    name: "New Zealand Women tour of Australia, 2026",
    startDate: "Oct 18",
    endDate: "Oct 22",
    odi: 0,
    t20: 3,
    test: 0,
    squads: 0,
    matches: 0,
  },
  {
    id: "181dfb42-895f-4a4d-8907-94c125df9871",
    name: "Australia tour of India, 2027",
    startDate: "Jan 21",
    endDate: "Mar 03",
    odi: 0,
    t20: 0,
    test: 5,
    squads: 0,
    matches: 0,
  },
  {
    id: "67e765d2-4c25-4959-a5f6-e5fb96f759a7",
    name: "Sri Lanka tour of New Zealand 2027",
    startDate: "2027-01-16",
    endDate: "Feb 16",
    odi: 3,
    t20: 3,
    test: 2,
    squads: 0,
    matches: 4,
  },
  {
    id: "d8ce235b-bf83-423d-8ac3-764b94cb607c",
    name: "Sri Lanka tour of New Zealand 2027",
    startDate: "Jan 16",
    endDate: "Feb 16",
    odi: 3,
    t20: 3,
    test: 2,
    squads: 0,
    matches: 0,
  },
  {
    id: "db2ae42c-2496-43c5-9af7-87010194c355",
    name: "Zimbabwe tour of India, 2027",
    startDate: "Jan 03",
    endDate: "Jan 09",
    odi: 3,
    t20: 0,
    test: 0,
    squads: 0,
    matches: 0,
  },
  {
    id: "93247670-a816-4dde-a282-be0e867e3d26",
    name: "England tour of South Africa, 2026-27",
    startDate: "Dec 17",
    endDate: "Jan 15",
    odi: 3,
    t20: 0,
    test: 3,
    squads: 0,
    matches: 0,
  },
  {
    id: "66b6a70a-a9a5-4c79-b98f-ffe3a2006613",
    name: "Vijay Hazare Trophy Plate 2026",
    startDate: "2026-12-14",
    endDate: "Dec 27",
    odi: 16,
    t20: 0,
    test: 0,
    squads: 0,
    matches: 16,
  },
  {
    id: "b93ffb2e-968b-4940-bd81-969b2e650678",
    name: "Vijay Hazare Trophy Elite 2026-27",
    startDate: "Dec 14",
    endDate: "Jan 08",
    odi: 119,
    t20: 0,
    test: 0,
    squads: 0,
    matches: 0,
  },
  {
    id: "f0606c40-1204-4b50-9f40-bad18975c8ba",
    name: "Sri Lanka tour of India, 2026",
    startDate: "Dec 13",
    endDate: "Dec 27",
    odi: 3,
    t20: 3,
    test: 0,
    squads: 0,
    matches: 0,
  },
  {
    id: "c6ae878d-fcb7-4342-a7d7-a65ee3fe3de2",
    name: "Big Bash League 2026-27",
    startDate: "2026-12-12",
    endDate: "Jan 26",
    odi: 0,
    t20: 44,
    test: 0,
    squads: 0,
    matches: 44,
  },
  {
    id: "831d642d-5e56-4d7b-a209-2bd71664f077",
    name: "Bangladesh Women tour of New Zealand 2026",
    startDate: "Dec 10",
    endDate: "Dec 23",
    odi: 3,
    t20: 3,
    test: 0,
    squads: 0,
    matches: 0,
  },
  {
    id: "b9ea877f-0b3b-4b63-8585-6b0d39e87528",
    name: "India A tour of Nepal, 2026",
    startDate: "2026-12-09",
    endDate: "Dec 13",
    odi: 0,
    t20: 3,
    test: 0,
    squads: 0,
    matches: 3,
  },
  {
    id: "6a3b3216-1fe2-4263-9345-5a25f2dde7fb",
    name: "India Women tour of South Africa, 2026",
    startDate: "Dec 09",
    endDate: "Dec 30",
    odi: 3,
    t20: 3,
    test: 1,
    squads: 0,
    matches: 0,
  },
  {
    id: "5bb37247-d995-429a-b269-3a5f8517c4f2",
    name: "New Zealand tour of Australia, 2026-27",
    startDate: "Dec 09",
    endDate: "Jan 08",
    odi: 0,
    t20: 0,
    test: 4,
    squads: 0,
    matches: 0,
  },
  {
    id: "3197381a-f366-4883-8df6-9a437085a7ab",
    name: "England A Women tour of India 2026",
    startDate: "Nov 30",
    endDate: "Dec 22",
    odi: 3,
    t20: 3,
    test: 1,
    squads: 0,
    matches: 0,
  },
  {
    id: "e52665ad-f801-47a8-85f7-b4fe9fdefdb5",
    name: "England Women U19 tour of India 2026",
    startDate: "Nov 26",
    endDate: "Dec 06",
    odi: 0,
    t20: 5,
    test: 0,
    squads: 0,
    matches: 0,
  },
  {
    id: "7acadb0c-bc4e-4c91-8c47-7bbe53f2227b",
    name: "Bangladesh tour of South Africa, 2026",
    startDate: "Nov 15",
    endDate: "Dec 13",
    odi: 3,
    t20: 3,
    test: 2,
    squads: 0,
    matches: 0,
  },
  {
    id: "d7c7977a-0a0a-41d2-9e2b-6481943eee7c",
    name: "Syed Mushtaq Ali Trophy Elite 2026",
    startDate: "Nov 14",
    endDate: "Dec 06",
    odi: 0,
    t20: 124,
    test: 0,
    squads: 0,
    matches: 0,
  },
];

async function main() {
  try {
    console.log("");
    console.log("======================================");
    console.log("🏏 Series MongoDB Sync");
    console.log("======================================");

    await connectDB();

    const result = await seriesSyncService.syncSeries(seriesData);

    const total = await seriesSyncService.getSeriesCount();

    console.log("");
    console.log(`✅ Series synced: ${result.synced}`);
    console.log(`📦 Series in MongoDB: ${total}`);
    console.log("======================================");
    console.log("");

    process.exit(0);
  } catch (error) {
    console.error("");
    console.error("❌ Series sync failed:");
    console.error(error);
    console.error("");

    process.exit(1);
  }
}

main();