/**
 * Demo Data Seeding Script
 * 
 * This script creates demo accounts with comprehensive dummy data for showcasing the system.
 * 
 * Usage:
 *   npx tsx scripts/seed-demo.ts
 * 
 * Or with ts-node:
 *   ts-node scripts/seed-demo.ts
 */

// Load environment variables FIRST before any imports that need them
// Use require for synchronous loading before TypeScript imports
const dotenv = require('dotenv')
const path = require('path')
const fs = require('fs')

// Load .env.local file
const envLocalPath = path.resolve(process.cwd(), '.env.local')
const envPath = path.resolve(process.cwd(), '.env')

if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath })
} else if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath })
}

// Verify that we have the required environment variable
if (!process.env.MONGODB_URI && !process.env.MONGO_URI) {
  console.error('❌ Error: MONGODB_URI or MONGO_URI not found in .env.local or .env')
  console.error('Please make sure your .env.local file contains one of these variables.')
  process.exit(1)
}

// Now import modules that depend on environment variables
import mongoose from 'mongoose'
import connectDB from '../lib/mongodb'
import { hashPassword } from '../lib/auth'
import User from '../models/User'
import GameEntry from '../models/GameEntry'
import Review from '../models/Review'
import List from '../models/List'
import Activity from '../models/Activity'
import Comment from '../models/Comment'
import Notification from '../models/Notification'

// Popular games with RAWG IDs for demo (no duplicates)
const POPULAR_GAMES = [
  { id: 3498, name: 'Grand Theft Auto V', slug: 'grand-theft-auto-v' },
  { id: 3328, name: 'The Witcher 3: Wild Hunt', slug: 'the-witcher-3-wild-hunt' },
  { id: 4200, name: 'Portal 2', slug: 'portal-2' },
  { id: 5286, name: 'Tomb Raider (2013)', slug: 'tomb-raider' },
  { id: 13536, name: 'Portal', slug: 'portal' },
  { id: 1942, name: 'The Elder Scrolls V: Skyrim', slug: 'the-elder-scrolls-v-skyrim' },
  { id: 4291, name: 'Counter-Strike: Global Offensive', slug: 'counter-strike-global-offensive' },
  { id: 7032, name: 'Cyberpunk 2077', slug: 'cyberpunk-2077' },
  { id: 13537, name: 'Fallout 4', slug: 'fallout-4' },
  { id: 58175, name: 'It Takes Two', slug: 'it-takes-two' },
  { id: 22509, name: 'Among Us', slug: 'among-us' },
  { id: 28, name: 'Red Dead Redemption 2', slug: 'red-dead-redemption-2' },
  { id: 2274, name: 'Half-Life 2', slug: 'half-life-2' },
  { id: 3272, name: 'BioShock Infinite', slug: 'bioshock-infinite' },
  { id: 5286, name: 'Tomb Raider (2013)', slug: 'tomb-raider' },
]

const REVIEWS = [
  {
    rating: 5,
    body: "This game is absolutely phenomenal! The story, the gameplay, the graphics - everything is top-notch. I've put over 200 hours into this and still haven't seen everything. Highly recommended!",
  },
  {
    rating: 4,
    body: "Really solid game with great mechanics. The open world is beautiful and the side quests are engaging. A few bugs here and there, but nothing game-breaking. Worth every penny.",
  },
  {
    rating: 5,
    body: "One of the best games I've played this year. The narrative is compelling and the character development is outstanding. Can't wait for the sequel!",
  },
  {
    rating: 3,
    body: "It's okay. Has some fun moments but gets repetitive after a while. The graphics are good but the story is a bit predictable. Decent game overall.",
  },
  {
    rating: 5,
    body: "Masterpiece! This game redefined the genre for me. Every detail is crafted with care, from the music to the level design. A must-play for any gaming enthusiast.",
  },
  {
    rating: 4,
    body: "Great game with a lot of content. The combat system is smooth and the world is immersive. Some pacing issues in the middle, but the ending makes up for it.",
  },
]

const LIST_DESCRIPTIONS = [
  "My all-time favorite games that I can replay anytime.",
  "Games I'm planning to play in the near future.",
  "Hidden gems that deserve more attention.",
  "Best co-op games to play with friends.",
  "Games that made me emotional.",
  "Must-play indie titles.",
]

async function seedDemo() {
  try {
    console.log('🌱 Starting demo data seeding...')
    
    await connectDB()
    console.log('✅ Connected to database')

    // Clear existing demo data (optional - comment out if you want to keep existing data)
    const demoEmails = ['demo@lvlone.com', 'alice@demo.com', 'bob@demo.com', 'charlie@demo.com']
    const demoUsernames = ['demo', 'alice_gamer', 'bobplays', 'charlie_b']
    
    // Find users by email OR username
    const demoUsers = await User.find({ 
      $or: [
        { email: { $in: demoEmails } },
        { username: { $in: demoUsernames } }
      ]
    })
    
    if (demoUsers.length > 0) {
      const demoUserIds = demoUsers.map(u => u._id)
      console.log(`🗑️  Found ${demoUsers.length} existing demo users, cleaning up...`)
      console.log(`   Users to delete: ${demoUsers.map(u => `${u.username} (${u.email})`).join(', ')}`)
      
      // Delete in order to respect foreign key constraints
      // Delete comments first (they reference reviews)
      const commentResult = await Comment.deleteMany({ userId: { $in: demoUserIds } })
      // Delete reviews
      const reviewResult = await Review.deleteMany({ userId: { $in: demoUserIds } })
      // Delete other related data
      const notificationResult = await Notification.deleteMany({ userId: { $in: demoUserIds } })
      const activityResult = await Activity.deleteMany({ userId: { $in: demoUserIds } })
      const listResult = await List.deleteMany({ userId: { $in: demoUserIds } })
      const gameEntryResult = await GameEntry.deleteMany({ userId: { $in: demoUserIds } })
      // Finally delete users
      const userResult = await User.deleteMany({ 
        $or: [
          { _id: { $in: demoUserIds } },
          { email: { $in: demoEmails } },
          { username: { $in: demoUsernames } }
        ]
      })
      
      console.log(`   Deleted: ${userResult.deletedCount} users, ${gameEntryResult.deletedCount} game entries, ${reviewResult.deletedCount} reviews`)
      console.log('✅ Cleared existing demo data')
      
      // Wait a moment for MongoDB to process deletions
      await new Promise(resolve => setTimeout(resolve, 500))
      
      // Verify deletion
      const remainingUsers = await User.find({ 
        $or: [
          { email: { $in: demoEmails } },
          { username: { $in: demoUsernames } }
        ]
      })
      if (remainingUsers.length > 0) {
        console.warn(`⚠️  Warning: ${remainingUsers.length} demo users still exist: ${remainingUsers.map(u => u.username).join(', ')}`)
        console.warn(`   Attempting to force delete...`)
        await User.deleteMany({ 
          $or: [
            { email: { $in: demoEmails } },
            { username: { $in: demoUsernames } }
          ]
        })
      }
    }

    // Create demo users
    const demoPassword = await hashPassword('demo123')
    
    const users = [
      {
        name: 'Demo User',
        username: 'demo',
        email: 'demo@lvlone.com',
        passwordHash: demoPassword,
        bio: 'Welcome to my profile! Check out my gaming journey and reviews.',
        avatarUrl: undefined,
        stats: {
          gamesPlayed: 0,
          avgRating: 0,
          hoursPlayed: 0,
          reviewsCount: 0,
          followersCount: 0,
          followingCount: 0,
        },
      },
      {
        name: 'Alice Johnson',
        username: 'alice_gamer',
        email: 'alice@demo.com',
        passwordHash: demoPassword,
        bio: 'Hardcore gamer and streamer. Love RPGs and adventure games!',
        avatarUrl: undefined,
        stats: {
          gamesPlayed: 0,
          avgRating: 0,
          hoursPlayed: 0,
          reviewsCount: 0,
          followersCount: 0,
          followingCount: 0,
        },
      },
      {
        name: 'Bob Smith',
        username: 'bobplays',
        email: 'bob@demo.com',
        passwordHash: demoPassword,
        bio: 'Casual gamer who enjoys indie titles and story-driven games.',
        avatarUrl: undefined,
        stats: {
          gamesPlayed: 0,
          avgRating: 0,
          hoursPlayed: 0,
          reviewsCount: 0,
          followersCount: 0,
          followingCount: 0,
        },
      },
      {
        name: 'Charlie Brown',
        username: 'charlie_b',
        email: 'charlie@demo.com',
        passwordHash: demoPassword,
        bio: 'Game collector and reviewer. Always looking for the next great game!',
        avatarUrl: undefined,
        stats: {
          gamesPlayed: 0,
          avgRating: 0,
          hoursPlayed: 0,
          reviewsCount: 0,
          followersCount: 0,
          followingCount: 0,
        },
      },
    ]

    const createdUsers = await User.insertMany(users)
    console.log(`✅ Created ${createdUsers.length} demo users`)

    const [demoUser, alice, bob, charlie] = createdUsers

    // Create game library entries for each user
    const statuses: Array<'playing' | 'played' | 'wishlist' | 'favorite' | 'dropped'> = 
      ['playing', 'played', 'wishlist', 'favorite']
    
    const gameEntries = []
    const activities = []

    // Demo user's library - ensure no duplicates
    const demoUserGames = new Set<number>()
    let demoGameCount = 0
    for (let i = 0; demoGameCount < 12 && i < POPULAR_GAMES.length * 2; i++) {
      const game = POPULAR_GAMES[i % POPULAR_GAMES.length]
      if (demoUserGames.has(game.id)) continue
      
      demoUserGames.add(game.id)
      const status = statuses[demoGameCount % statuses.length] as any
      
      gameEntries.push({
        userId: demoUser._id,
        rawgId: game.id,
        title: game.name,
        coverUrl: undefined, // Will be fetched from RAWG API when needed
        platforms: ['PC', 'PlayStation', 'Xbox'],
        status,
        progress: status === 'playing' ? Math.floor(Math.random() * 80) + 10 : undefined,
        hours: status === 'played' ? Math.floor(Math.random() * 100) + 10 : undefined,
        rating: status === 'played' ? Math.floor(Math.random() * 3) + 3 : undefined,
      })

      activities.push({
        userId: demoUser._id,
        type: 'status',
        payload: {
          gameId: game.id,
          title: game.name,
          status,
        },
        createdAt: new Date(Date.now() - demoGameCount * 86400000), // Spread over days
      })
      demoGameCount++
    }

    // Alice's library - ensure no duplicates
    const aliceGames = new Set<number>()
    let aliceGameCount = 0
    for (let i = 0; aliceGameCount < 8 && i < POPULAR_GAMES.length * 2; i++) {
      const game = POPULAR_GAMES[(i + 2) % POPULAR_GAMES.length]
      if (aliceGames.has(game.id)) continue
      
      aliceGames.add(game.id)
      const status = statuses[aliceGameCount % statuses.length] as any
      
      gameEntries.push({
        userId: alice._id,
        rawgId: game.id,
        title: game.name,
        platforms: ['PC', 'Nintendo Switch'],
        status,
        progress: status === 'playing' ? Math.floor(Math.random() * 70) + 20 : undefined,
        hours: status === 'played' ? Math.floor(Math.random() * 150) + 20 : undefined,
        rating: status === 'played' ? Math.floor(Math.random() * 2) + 4 : undefined,
      })
      aliceGameCount++
    }

    // Bob's library
    for (let i = 0; i < 6; i++) {
      const game = POPULAR_GAMES[(i + 5) % POPULAR_GAMES.length]
      
      gameEntries.push({
        userId: bob._id,
        rawgId: game.id,
        title: game.name,
        platforms: ['PC'],
        status: 'wishlist' as any,
      })
    }

    // Charlie's library - ensure no duplicates
    const charlieGames = new Set<number>()
    let charlieGameCount = 0
    for (let i = 0; charlieGameCount < 10 && i < POPULAR_GAMES.length * 2; i++) {
      const game = POPULAR_GAMES[(i + 3) % POPULAR_GAMES.length]
      if (charlieGames.has(game.id)) continue
      
      charlieGames.add(game.id)
      const status = statuses[charlieGameCount % statuses.length] as any
      
      gameEntries.push({
        userId: charlie._id,
        rawgId: game.id,
        title: game.name,
        platforms: ['PC', 'PlayStation 5'],
        status,
        hours: status === 'played' ? Math.floor(Math.random() * 200) + 30 : undefined,
        rating: status === 'played' ? Math.floor(Math.random() * 2) + 4 : undefined,
      })
      charlieGameCount++
    }

    await GameEntry.insertMany(gameEntries)
    console.log(`✅ Created ${gameEntries.length} game library entries`)

    // Create reviews - ensure no duplicates (one review per user per game)
    const reviews = []
    const reviewGames = POPULAR_GAMES.slice(0, 6)
    const reviewGameIds = new Set<number>()

    // Demo user reviews
    for (let i = 0; i < 4 && i < reviewGames.length; i++) {
      const game = reviewGames[i]
      if (reviewGameIds.has(game.id)) continue // Skip if already reviewed this game
      reviewGameIds.add(game.id)
      
      const review = REVIEWS[i]
      
      reviews.push({
        userId: demoUser._id,
        rawgId: game.id,
        rating: review.rating,
        body: review.body,
        spoiler: false,
        likesCount: Math.floor(Math.random() * 20) + 5,
        commentsCount: Math.floor(Math.random() * 5),
      })

      activities.push({
        userId: demoUser._id,
        type: 'review',
        payload: {
          gameId: game.id,
          title: game.name,
          reviewId: null, // Will be updated after creation
        },
        createdAt: new Date(Date.now() - (i + 1) * 2 * 86400000),
      })
    }

    // Alice reviews - ensure unique games
    const aliceReviewedGames = new Set<number>()
    for (let i = 0; i < 3 && i < reviewGames.length; i++) {
      const game = reviewGames[(i + 1) % reviewGames.length]
      if (aliceReviewedGames.has(game.id)) continue
      aliceReviewedGames.add(game.id)
      
      const review = REVIEWS[(i + 2) % REVIEWS.length]
      
      reviews.push({
        userId: alice._id,
        rawgId: game.id,
        rating: review.rating,
        body: review.body,
        spoiler: false,
        likesCount: Math.floor(Math.random() * 15) + 3,
        commentsCount: Math.floor(Math.random() * 3),
      })
    }

    // Bob reviews - ensure unique games
    const bobReviewedGames = new Set<number>()
    for (let i = 0; i < 2 && i < reviewGames.length; i++) {
      const game = reviewGames[(i + 3) % reviewGames.length]
      if (bobReviewedGames.has(game.id)) continue
      bobReviewedGames.add(game.id)
      
      reviews.push({
        userId: bob._id,
        rawgId: game.id,
        rating: 4,
        body: REVIEWS[4].body,
        spoiler: false,
        likesCount: Math.floor(Math.random() * 10) + 2,
        commentsCount: 1,
      })
    }

    // Check for existing reviews to avoid duplicates
    if (reviews.length > 0) {
      // Delete any existing reviews for these user/game combinations first
      for (const review of reviews) {
        await Review.deleteMany({
          userId: review.userId,
          rawgId: review.rawgId,
        })
      }
    }
    
    // Insert reviews one by one to handle any duplicate errors gracefully
    const createdReviews = []
    for (const review of reviews) {
      try {
        // Check if review already exists
        const existing = await Review.findOne({
          userId: review.userId,
          rawgId: review.rawgId,
        })
        if (existing) {
          console.warn(`   Skipping duplicate review for game ${review.rawgId} by user ${review.userId}`)
          createdReviews.push(existing) // Use existing review
        } else {
          const result = await Review.create(review)
          createdReviews.push(result)
        }
      } catch (error: any) {
        if (error.code === 11000) {
          console.warn(`   Duplicate review skipped for game ${review.rawgId} by user ${review.userId}`)
          // Try to get the existing review
          const existing = await Review.findOne({
            userId: review.userId,
            rawgId: review.rawgId,
          })
          if (existing) {
            createdReviews.push(existing)
          }
        } else {
          console.error(`   Error creating review:`, error.message)
        }
      }
    }
    console.log(`✅ Created ${createdReviews.length} reviews`)

    // Update review IDs in activities
    let reviewIdx = 0
    for (const activity of activities) {
      if (activity.type === 'review' && reviewIdx < createdReviews.length) {
        activity.payload.reviewId = createdReviews[reviewIdx]._id
        reviewIdx++
      }
    }

    // Create comments on reviews
    const comments = []
    for (let i = 0; i < Math.min(createdReviews.length, 8); i++) {
      const review = createdReviews[i]
      const commenters = [alice, bob, charlie].filter(u => u._id.toString() !== review.userId.toString())
      const commenter = commenters[Math.floor(Math.random() * commenters.length)]
      
      comments.push({
        userId: commenter._id,
        reviewId: review._id,
        body: i % 2 === 0 
          ? 'Great review! I totally agree with your points.'
          : 'Thanks for the detailed breakdown. I might have to check this out!',
        createdAt: new Date(review.createdAt.getTime() + 86400000),
      })
    }

    if (comments.length > 0) {
      await Comment.insertMany(comments)
      console.log(`✅ Created ${comments.length} comments`)
      
      // Update comment counts
      for (const review of createdReviews) {
        const commentCount = comments.filter(c => c.reviewId.toString() === review._id.toString()).length
        if (commentCount > 0) {
          await Review.updateOne({ _id: review._id }, { commentsCount: commentCount })
        }
      }
    }

    // Create lists
    const lists = []
    
    // Demo user lists
    lists.push({
      userId: demoUser._id,
      title: 'My Favorite RPGs',
      description: LIST_DESCRIPTIONS[0],
      items: POPULAR_GAMES.slice(0, 5).map((game, idx) => ({
        rawgId: game.id,
        position: idx + 1,
      })),
      visibility: 'public' as const,
    })

    lists.push({
      userId: demoUser._id,
      title: 'Games to Play This Year',
      description: LIST_DESCRIPTIONS[1],
      items: POPULAR_GAMES.slice(5, 8).map((game, idx) => ({
        rawgId: game.id,
        position: idx + 1,
      })),
      visibility: 'public' as const,
    })

    // Alice's lists
    lists.push({
      userId: alice._id,
      title: 'Hidden Gems',
      description: LIST_DESCRIPTIONS[2],
      items: POPULAR_GAMES.slice(2, 5).map((game, idx) => ({
        rawgId: game.id,
        position: idx + 1,
      })),
      visibility: 'public' as const,
    })

    const createdLists = await List.insertMany(lists)
    console.log(`✅ Created ${createdLists.length} lists`)

    // Add list activities
    for (const list of createdLists) {
      activities.push({
        userId: list.userId,
        type: 'list',
        payload: {
          listId: list._id,
          title: list.title,
        },
        createdAt: new Date(Date.now() - Math.random() * 7 * 86400000),
      })
    }

    // Create follow relationships
    const follows = [
      { follower: demoUser._id, following: alice._id },
      { follower: demoUser._id, following: bob._id },
      { follower: alice._id, following: demoUser._id },
      { follower: alice._id, following: charlie._id },
      { follower: bob._id, following: demoUser._id },
      { follower: charlie._id, following: demoUser._id },
      { follower: charlie._id, following: alice._id },
    ]

    // Update follow counts and create activities
    for (const follow of follows) {
      await User.updateOne({ _id: follow.follower }, { $inc: { 'stats.followingCount': 1 } })
      await User.updateOne({ _id: follow.following }, { $inc: { 'stats.followersCount': 1 } })
      
      activities.push({
        userId: follow.follower,
        type: 'follow',
        payload: {
          targetUserId: follow.following,
        },
        createdAt: new Date(Date.now() - Math.random() * 30 * 86400000),
      })
    }
    console.log(`✅ Created ${follows.length} follow relationships`)

    // Create notifications
    const notifications = []
    
    // Notifications for demo user
    notifications.push({
      userId: demoUser._id,
      type: 'follow',
      payload: {
        actorId: alice._id,
      },
      read: false,
    })

    if (createdReviews.length > 0) {
      notifications.push({
        userId: demoUser._id,
        type: 'review_comment',
        payload: {
          actorId: bob._id,
          reviewId: createdReviews[0]._id,
        },
        read: false,
      })
    }

    // Notifications for Alice
    notifications.push({
      userId: alice._id,
      type: 'follow',
      payload: {
        actorId: demoUser._id,
      },
      read: true,
    })

    if (notifications.length > 0) {
      await Notification.insertMany(notifications)
      console.log(`✅ Created ${notifications.length} notifications`)
    }

    // Create activities
    await Activity.insertMany(activities)
    console.log(`✅ Created ${activities.length} activities`)

    // Update user stats
    // Demo user stats
    const demoGames = gameEntries.filter(e => e.userId.toString() === demoUser._id.toString())
    const demoPlayedGames = demoGames.filter(g => g.status === 'played')
    const demoHours = demoPlayedGames.reduce((sum, g) => sum + (g.hours || 0), 0)
    const demoRatings = demoPlayedGames.filter(g => g.rating).map(g => g.rating!)
    const demoAvgRating = demoRatings.length > 0 
      ? demoRatings.reduce((sum, r) => sum + r, 0) / demoRatings.length 
      : 0

    await User.updateOne({ _id: demoUser._id }, {
      $set: {
        'stats.gamesPlayed': demoPlayedGames.length,
        'stats.avgRating': Math.round(demoAvgRating * 10) / 10,
        'stats.hoursPlayed': demoHours,
        'stats.reviewsCount': createdReviews.filter(r => r.userId.toString() === demoUser._id.toString()).length,
      },
    })

    // Alice stats
    const aliceGameEntries = gameEntries.filter(e => e.userId.toString() === alice._id.toString())
    const alicePlayedGames = aliceGameEntries.filter(g => g.status === 'played')
    const aliceHours = alicePlayedGames.reduce((sum, g) => sum + (g.hours || 0), 0)
    const aliceRatings = alicePlayedGames.filter(g => g.rating).map(g => g.rating!)
    const aliceAvgRating = aliceRatings.length > 0 
      ? aliceRatings.reduce((sum, r) => sum + r, 0) / aliceRatings.length 
      : 0

    await User.updateOne({ _id: alice._id }, {
      $set: {
        'stats.gamesPlayed': alicePlayedGames.length,
        'stats.avgRating': Math.round(aliceAvgRating * 10) / 10,
        'stats.hoursPlayed': aliceHours,
        'stats.reviewsCount': createdReviews.filter(r => r.userId.toString() === alice._id.toString()).length,
      },
    })

    console.log('✅ Updated user statistics')

    console.log('\n🎉 Demo data seeding completed successfully!')
    console.log('\n📋 Demo Account Credentials:')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('Main Demo Account:')
    console.log('  Email: demo@lvlone.com')
    console.log('  Password: demo123')
    console.log('  Username: demo')
    console.log('\nAdditional Accounts:')
    console.log('  Alice: alice@demo.com / demo123 (username: alice_gamer)')
    console.log('  Bob: bob@demo.com / demo123 (username: bobplays)')
    console.log('  Charlie: charlie@demo.com / demo123 (username: charlie_b)')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

  } catch (error) {
    console.error('❌ Error seeding demo data:', error)
    process.exit(1)
  } finally {
    await mongoose.connection.close()
    console.log('✅ Database connection closed')
  }
}

// Run the seeding
if (require.main === module) {
  seedDemo()
    .then(() => {
      console.log('✨ Seeding script finished')
      process.exit(0)
    })
    .catch((error) => {
      console.error('💥 Seeding script failed:', error)
      process.exit(1)
    })
}

export default seedDemo

