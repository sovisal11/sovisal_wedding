import type { Language } from '../types/wedding';

export interface RoyalInvitationCopy {
  pageTitleSuffix: string;
  monogramAlt: string;
  names: {
    groom: string;
    bride: string;
    groomFather: string;
    groomMother: string;
    brideFather: string;
    brideMother: string;
  };
  navigation: {
    backToInvitation: string;
    invitation: string;
    date: string;
    celebration: string;
    venue: string;
    guestCamera: string;
    mainNavigation: string;
  };
  hero: {
    curtainSubtitle: string;
    openInvitation: string;
    invitationAria: string;
    together: string;
    invitationLine1: string;
    invitationLine2: string;
    discover: string;
    guestCamera: string;
    theCouple: string;
    brideParents: string;
    groomParents: string;
  };
  countdown: {
    kicker: string;
    heading: string;
    month: string;
    day: string;
    year: string;
    location: string;
    date: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
  gallery: {
    kicker: string;
    heading: string;
    subtitle: string;
    ariaLabel: string;
  };
  timeline: {
    kicker: string;
    heading: string;
    welcomeTime: string;
    welcomeTitle: string;
    welcomeText: string;
    ceremonyTitle: string;
    ceremonyText: string;
    announcedTime: string;
    cocktailTitle: string;
    cocktailText: string;
    dinnerTitle: string;
    dinnerText: string;
  };
  venue: {
    kicker: string;
    heading: string;
    descriptionPrefix: string;
    descriptionSuffix: string;
    mapButton: string;
  };
  wishes: {
    kicker: string;
    heading: string;
    intro: string;
    label: string;
    placeholder: string;
    submit: string;
    update: string;
    personalLink: string;
    existing: string;
    savedNew: string;
    savedUpdate: string;
    validation: string;
    error: string;
  };
  viewer: {
    previous: string;
    next: string;
    close: string;
  };
  footer: {
    date: string;
    location: string;
  };
}

export const COPY: Record<Language, RoyalInvitationCopy> = {
  km: {
    pageTitleSuffix: 'ពិធីមង្គលការរបស់យើង',
    monogramAlt: 'សញ្ញាពិធីអាពាហ៍ពិពាហ៍ S និង Y',
    names: {
      groom: 'លឿង សុវិសាល',
      bride: 'លី ឈុនអ៊ី',
      groomFather: 'H.E. Doung Loeung',
      groomMother: 'LCT Sean Kimnang',
      brideFather: 'Mr LY Youlong',
      brideMother: 'Mrs Sam Keang',
    },
    navigation: {
      backToInvitation: 'ត្រឡប់ទៅលិខិតអញ្ជើញ',
      invitation: 'លិខិតអញ្ជើញ',
      date: 'កាលបរិច្ឆេទ',
      celebration: 'កម្មវិធី',
      venue: 'ទីតាំង',
      guestCamera: 'កាមេរ៉ាភ្ញៀវ',
      mainNavigation: 'ការរុករកមេ',
    },
    hero: {
      curtainSubtitle: 'ពិធីអាពាហ៍ពិពាហ៍កម្ពុជាស្តិលរាជ',
      openInvitation: 'បើកលិខិតអញ្ជើញ',
      invitationAria: 'លិខិតអញ្ជើញមង្គលការ',
      together: 'សេចក្ដីគោរពដោយគ្រួសារ',
      invitationLine1: 'សូមគោរពអញ្ជើញឱ្យចូលរួម',
      invitationLine2: 'នៅពិធីអាពាហ៍ពិពាហ៍របស់យើង',
      discover: 'ស្វែងយល់កម្មវិធី',
      guestCamera: 'កាមេរ៉ាភ្ញៀវ',
      theCouple: 'ប្ដី និង កូនក្រមុំ',
      brideParents: 'ឪពុកម្តាយកូនក្រមុំ',
      groomParents: 'ឪពុកម្តាយកូនប្ដី',
    },
    countdown: {
      kicker: 'រង់ចាំពេលវេលាដ៏អានុកូល',
      heading: 'រាប់ថយដល់ថ្ងៃអាពាហ៍ពិពាហ៍',
      month: 'មករា',
      day: '១៨',
      year: '២០២៧',
      location: 'ភ្នំពេញ, ប្រទេសកម្ពុជា',
      date: '១៨ មករា ២០២៧',
      days: 'ថ្ងៃ',
      hours: 'ម៉ោង',
      minutes: 'នាទី',
      seconds: 'វិនាទី',
    },
    gallery: {
      kicker: 'មុនពេលសន្យារបស់យើង',
      heading: 'ដំណើររួមគ្នា',
      subtitle: 'ការចងចាំនៃពេលវេលាដែលនាំមកដល់ថ្ងៃពិសេសនេះ។',
      ariaLabel: 'រូបភាពមុនពិធីមង្គលការ',
    },
    timeline: {
      kicker: 'លំដាប់កម្មវិធី',
      heading: 'ពេលវេលាដែលគួរចងចាំ',
      welcomeTime: 'មុនពេលពិធី',
      welcomeTitle: 'ការទទួលភ្ញៀវជាមេត្រី',
      welcomeText: 'ភ្ញៀវមកដល់ និងជួបជុំគ្នាក្នុងភាពសប្បាយរីករាយ។',
      ceremonyTitle: 'ពិធីមង្គលការ',
      ceremonyText: 'ការចាប់ផ្តើមដោយសេចក្ដីសប្បាយរីករាយជាមួយគ្រួសារ និងអ្នកស្នេហា។',
      announcedTime: 'កំណត់នៅពេលក្រោយ',
      cocktailTitle: 'ទទួលភ្ញៀវ',
      cocktailText: 'ព័ត៌មានកម្មវិធីសម្ដែងនឹងបានប្រកាសនៅពេលជិតថ្ងៃពិធី។',
      dinnerTitle: 'អាហារពេលល្ងាច និងតន្រ្តី',
      dinnerText: 'យប់នៃការសន្ទនាក្នុងសហគមន៍កម្ពុជា តន្ត្រី និងសេចក្ដីអបអរសាទរ។',
    },
    venue: {
      kicker: 'ទីតាំងពិធី',
      heading: 'ការជួបជុំក្នុងទីក្រុងភ្នំពេញ',
      descriptionPrefix: 'ពិធីនឹងប្រព្រឹត្តនៅ',
      descriptionSuffix: 'ក្នុង',
      mapButton: 'បើកក្នុង Google Maps',
    },
    wishes: {
      kicker: 'សារផ្ទាល់សម្រាប់ប្ដីកូនក្រមុំ',
      heading: 'ផ្ញើជូនពរមង្គល',
      intro: 'សាររបស់អ្នកនឹងមិនបង្ហាញជាសាធារណៈ ហើយអាចកែប្រែបានតាមតំណលិខិតអញ្ជើញផ្ទាល់ខ្លួន។',
      label: 'សរសេរដោយសេចក្ដីស្រឡាញ់',
      placeholder: 'ដល់ Loeung Sovisal និង LY Chhun Y',
      submit: 'ផ្ញើពរផ្ទាល់',
      update: 'កែប្រែពររបស់អ្នក',
      personalLink: 'សូមប្រើតំណលិខិតអញ្ជើញផ្ទាល់ខ្លួនដើម្បីផ្ញើពរផ្ទាល់។',
      existing: 'អ្នកបានផ្ញើពរមួយរួចហើយ។ អ្នកអាចកែប្រែបានខាងក្រោម។',
      savedNew: 'ពរផ្ទាល់របស់អ្នកត្រូវបានរក្សាទុក។',
      savedUpdate: 'ពរផ្ទាល់របស់អ្នកត្រូវបានរក្សាទុក។ អ្នកអាចកែប្រែបានគ្រប់ពេល។',
      validation: 'សូមសរសេរសារ។',
      error: 'មិនអាចរក្សាទុកពររបស់អ្នកបានទេ សូមព្យាយាមម្ដងទៀត។',
    },
    viewer: {
      previous: 'រូបភាពមុន',
      next: 'រូបភាពបន្ទាប់',
      close: 'បិទកម្មវិធីមើលរូបភាព',
    },
    footer: {
      date: '១៨ មករា ២០២៧',
      location: 'ភ្នំពេញ ប្រទេសកម្ពុជា',
    },
  },
  en: {
    pageTitleSuffix: 'Our Wedding Day',
    monogramAlt: 'S and Y wedding monogram',
    names: {
      groom: 'Loeung Sovisal',
      bride: 'LY Chhun Y',
      groomFather: 'H.E. Doung Loeung',
      groomMother: 'LCT Sean Kimnang',
      brideFather: 'Mr LY Youlong',
      brideMother: 'Mrs Sam Keang',
    },
    navigation: {
      backToInvitation: 'Back to the invitation',
      invitation: 'The Invitation',
      date: 'The Date',
      celebration: 'Celebration',
      venue: 'The Venue',
      guestCamera: 'Guest Camera',
      mainNavigation: 'Main navigation',
    },
    hero: {
      curtainSubtitle: 'A Royal Cambodian Celebration',
      openInvitation: 'Open Invitation',
      invitationAria: 'Wedding invitation',
      together: 'Together with their families',
      invitationLine1: 'request the honour of your presence',
      invitationLine2: 'as they celebrate their marriage',
      discover: 'Discover the celebration',
      guestCamera: 'Guest camera',
      theCouple: 'The couple',
      brideParents: 'Parents of the bride',
      groomParents: 'Parents of the groom',
    },
    countdown: {
      kicker: 'One cherished moment awaits',
      heading: 'Counting down to forever',
      month: 'January',
      day: '18',
      year: '2027',
      location: 'Phnom Penh, Cambodia',
      date: 'January 18, 2027',
      days: 'Days',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
    },
    gallery: {
      kicker: 'Before the vows',
      heading: 'Our Journey Together',
      subtitle: 'A collection of moments leading to our special day.',
      ariaLabel: 'Pre-wedding photographs',
    },
    timeline: {
      kicker: 'The order of the celebration',
      heading: 'Moments to remember',
      welcomeTime: 'Before the ceremony',
      welcomeTitle: 'A warm welcome',
      welcomeText: 'Guests arrive and gather for a graceful welcome.',
      ceremonyTitle: 'The ceremony',
      ceremonyText: 'A ceremonial beginning shared with family and loved ones.',
      announcedTime: 'To be announced',
      cocktailTitle: 'Cocktail hour',
      cocktailText: 'Reception details will be announced closer to the celebration.',
      dinnerTitle: 'Dinner & dancing',
      dinnerText: 'An evening of Cambodian hospitality, music and celebration.',
    },
    venue: {
      kicker: 'The celebration venue',
      heading: 'A gathering in Phnom Penh',
      descriptionPrefix: 'The ceremony will be hosted at',
      descriptionSuffix: 'in',
      mapButton: 'Open in Google Maps',
    },
    wishes: {
      kicker: 'A private note for the couple',
      heading: 'Leave a wish',
      intro: 'Your message remains private and can be updated anytime through your personal invitation link.',
      label: 'Write from the heart',
      placeholder: 'Dear Loeung Sovisal & LY Chhun Y,',
      submit: 'Send your private wish',
      update: 'Update your wish',
      personalLink: 'Use your personal invitation link to leave a private wish.',
      existing: 'You have already left a wish. You can update it below.',
      savedNew: 'Your private wish has been saved.',
      savedUpdate: 'Your private wish has been saved. You can update it any time.',
      validation: 'Please enter a message.',
      error: 'Your wish could not be saved. Please try again.',
    },
    viewer: {
      previous: 'Previous photograph',
      next: 'Next photograph',
      close: 'Close photograph viewer',
    },
    footer: {
      date: '18 January 2027',
      location: 'Phnom Penh, Cambodia',
    },
  },
};
