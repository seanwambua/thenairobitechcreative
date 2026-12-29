import prisma from '@/lib/prisma';
import placeholderImages from '@/lib/placeholder-images.json';
import { Role } from '@/lib/roles';
import bcrypt from 'bcryptjs';

export async function seedDatabase() {
  console.log('Starting database seed...');

  await prisma.comment.deleteMany({});
  await prisma.like.deleteMany({});
  await prisma.post.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.testimonial.deleteMany({});
  await prisma.settings.deleteMany({});
  await prisma.asset.deleteMany({});
  await prisma.feedback.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.account.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.verificationToken.deleteMany({});

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminName = process.env.ADMIN_NAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail) throw new Error('ADMIN_EMAIL is not set in the environment.');
  if (!adminName) throw new Error('ADMIN_NAME is not set in the environment.');
  if (!adminPassword) throw new Error('ADMIN_PASSWORD is not set in the environment.');

  const hashedPassword = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.create({
    data: {
      email: adminEmail,
      name: adminName,
      role: Role.ADMIN,
      status: 'APPROVED',
      hashedPassword: hashedPassword,
      image: placeholderImages.testimonial1Image.imageUrl,
    },
  });

  await prisma.account.create({
    data: {
      userId: adminUser.id,
      type: 'credentials',
      provider: 'credentials',
      providerAccountId: adminUser.id,
    },
  });

  const post = await prisma.post.create({
    data: {
      slug: 'my-first-post',
      title: 'My First Post',
      description: 'This is the description of my first post.',
      content: 'This is the content of my first post.',
      imageUrl: placeholderImages.blog1Image.imageUrl,
      imageHint: placeholderImages.blog1Image.imageHint,
      author: adminName,
      authorAvatarUrl: placeholderImages.testimonial1Image.imageUrl,
      authorAvatarHint: placeholderImages.testimonial1Image.imageHint,
      userId: adminUser.id,
    },
  });

  await prisma.like.create({
    data: {
      postId: post.id,
      userId: adminUser.id,
    }
  });

  await prisma.comment.create({
    data: {
      postId: post.id,
      userId: adminUser.id,
      content: "This is a great first comment!"
    }
  });

  await prisma.project.createMany({
    data: [
      {
        title: 'Interior Design Studio',
        description: 'A modern collaborative space for interior design founders and SMEs to streamline business operations.',
        keyFeatures: 'PaaS, collaboration, portals, project audit, legal frameworks, customer service, mvp',
        imageUrl: placeholderImages.project1.imageUrl,
        imageHint: 'ntc-logo',
        gridSpan: 'col-span-12 lg:col-span-8',
        icon: 'Boxes',
        isFavorite: true,
        userId: adminUser.id,
      },
      {
        title: 'SecureCSV',
        description: 'A financial management reconciliation tool.',
        keyFeatures: 'financial reconciliation, imani financial sevices',
        imageUrl: placeholderImages.project2.imageUrl,
        imageHint: 'ntc-logo',
        gridSpan: 'col-span-12 lg:col-span-4',
        icon: 'ShieldCheck',
        isFavorite: true,
        userId: adminUser.id,
      },
      {
        title: 'IFS - Guru',
        description: 'A financial management SaaS platform, for building wealth, and improving your fundability, paving a clear, secure path to your financial goals.',
        keyFeatures: 'budgeting, financial tracking, cashflow analysis, financial statements, financial management, imani financial sevices, mvp',
        imageUrl: placeholderImages.project3.imageUrl,
        imageHint: 'ntc-logo',
        gridSpan: 'col-span-12 lg:col-span-6',
        icon: 'BookOpen',
        isFavorite: true,
        userId: adminUser.id,
      },
      {
        title: 'Innovation Hub',
        description: 'Seamlessly move from ideation to creation with clarity.',
        keyFeatures: 'Startup, SMEs, Business Strategy, NTC',
        imageUrl: placeholderImages.project4.imageUrl,
        imageHint: 'ntc-logo',
        gridSpan: 'col-span-12 lg:col-span-6',
        icon: 'Rocket',
        isFavorite: true,
        userId: adminUser.id,
      },
    ],
  });

  await prisma.testimonial.create({
    data: {
      quote: 'I absolutely would recommend working with Sean. He is absolutely fantastic. Professional, smart, communicative and really deeply knowledgeable.',
      author: 'Valued Client',
      title: 'Founder',
      avatarUrl: placeholderImages.testimonial1Image.imageUrl,
      avatarHint: 'A happy customer',
      userId: adminUser.id,
    },
  });

  // Site assets seeded from the Cloudinary "NTC" folder links (these three
  // names mirror the site settings, so saving them keeps the site in sync).
  await prisma.asset.createMany({
    data: [
      {
        name: 'logo',
        url: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798463669/NTC/logo.png',
        alt: 'The Nairobi Tech Creative logo',
      },
      {
        name: 'heroImage',
        url: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798463670/NTC/heroImage.png',
        alt: 'Nairobi skyline hero image',
      },
      {
        name: 'founderImage',
        url: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798463671/NTC/founderImage.jpg',
        alt: 'Founder of The Nairobi Tech Creative',
      },
      {
        name: 'aboutSkylineImage',
        url: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798464748/NTC/aboutSkylineImage.jpg',
        alt: 'Nairobi skyline above the about page header',
      },
      {
        name: 'aboutWhyImage',
        url: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798465046/NTC/aboutWhyImage.jpg',
        alt: 'Westlands, Nairobi skyline',
      },
      {
        name: 'servicesHeaderImage',
        url: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798472067/NTC/servicesHeaderImage.png',
        alt: 'The Nairobi Tech Creative studio banner',
      },
      {
        name: 'servicesSectionImage',
        url: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798475140/NTC/servicesSectionImage.jpg',
        alt: 'Giraffe in the savannah of Nairobi National Park with the city skyline behind',
      },
    ],
  });

  await prisma.settings.createMany({
    data: [
      { key: 'heroImage', value: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798463670/NTC/heroImage.png' },
      { key: 'logo', value: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798463669/NTC/logo.png' },
      { key: 'founderImage', value: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798463671/NTC/founderImage.jpg' },
      { key: 'aboutSkylineImage', value: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798464748/NTC/aboutSkylineImage.jpg' },
      { key: 'aboutWhyImage', value: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798465046/NTC/aboutWhyImage.jpg' },
      { key: 'servicesHeaderImage', value: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798472067/NTC/servicesHeaderImage.png' },
      { key: 'servicesSectionImage', value: 'https://res.cloudinary.com/dyyl3kptw/image/upload/v1798475140/NTC/servicesSectionImage.jpg' },
      { key: 'founderName', value: adminName },
      {
        key: 'founderMessage',
        value:
          'At The Nairobi Tech Creative, we believe in the power of African innovation to solve global problems. We are not just building software; we are crafting digital solutions that empower communities, drive growth, and create lasting impact.',
      },
    ],
  });

  console.log('Database seeded successfully.');
}
