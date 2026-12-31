// the help page's text
import type { HelpGroup } from "../../ui/display"

export const bthsHelp: HelpGroup[] = [
  {
    title: "Getting started",
    items: [
      {
        question: "What is CourseCrib?",
        answer: "CourseCrib is built for Brooklyn Technical High School students to accurately simulate their 4-year schedule. This tool uses required classes, major specific classes, and electives to calculate course count, period count, and AP count. CourseCrib is designed to enforce the credits and classes necessary for Brooklyn Tech students to receive a Brooklyn Tech Diploma.",
      },
      {
        question: "How do I select a major?",
        answer: "Brooklyn Tech requires students to commit to a specific major starting junior year. You can think of your major at Brooklyn Tech as the classes that you will be required to take during your junior and senior years. Use the drop-down menu at the top of the 'Plan' tab to pick a major. Changing your major will reset your junior and senior year schedules and swap them with the mandatory courses for that major. Swapping majors will also reset all other edited/added courses in order to meet the necessary constraints such as the 3 AP limit, 10 maximum periods, and more.",
      },
    ],
  },
  {
    title: "Rules",
    items: [
      {
        question: "How many credits do I need?",
        answer: "At Brooklyn Tech, students are scheduled to complete an advanced regents diploma, as well as take additional courses in order to earn their Brooklyn Tech Diploma. This means earning a total of 44 credits and passing the necessary Regents exams, which can be done throughout middle school and high school. CourseCrib is designed to enforce these credits on each plan, so you don't need to worry about calculating your credits. 1 credit = 1 semester.",
        list: [
          ["English", "8 credits (8 semesters of ELA)"],
          ["History", "8 credits (4 Global, 2 US History, 1 PIG, 1 Economics)"],
          ["Math", "6 credits (2 Algebra I, 2 Geometry, 2 Algebra II)"],
          ["Science", "6 credits (2 Biology, 2 Physics, 2 Chemistry)"],
          ["World language", "6 credits (6 semesters of Chinese, French, German, Italian, or Spanish)"],
          ["Phys ed", "4 credits (8 semesters of gym, 0.5 credits each)"],
          ["Arts and engineering", "2 credits (2 semesters of DDP)"],
          ["Health", "1 credit (1 semester of Health Education)"],
          ["Major and electives", "3 credits (2 of them are AP CSP, majors cover the rest)"],
        ],
      },
      {
        question: "What is the period limit?",
        answer: "A standard day cannot exceed 10 periods. Excluding a mandatory lunch period and gym rotation period (gym, lab, free period, advisory for a semester), each student has 8 available periods that can be spent in class. Classes can be 1 or 2 periods. To see class information, you can either click on the class card in your plan, or go through the Explore page.",
      },
      {
        question: "What is the AP limit?",
        answer: "Advanced Placement courses are highly demanding, so Brooklyn Tech imposes a limit of 3 AP classes per year.",
      },
      {
        question: "What are electives?",
        answer: "Elective courses allow you to customize your schedule, but they can only be added if you have open periods left in your 10 period limit after your mandatory major and required courses.",
      },
    ],
  },
]
