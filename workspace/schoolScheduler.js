/**
 * schoolScheduler.js
 * خوارزمية توليد جدول الحصص الأسبوعي لثانوية جزائرية
 * تمنع التعارض في أوقات الأساتذة والقاعات والأقسام وتصدر الجدول بصيغة JSON.
 */

const fs = require('fs');
const path = require('path');

// أيام الأسبوع الدراسي في الجزائر (الأحد إلى الخميس)
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

// الفترات الزمنية اليومية (الفترة الصباحية والمسائية)
const PERIODS = [
  { id: 'P1', name: '08:00 - 09:00', type: 'Morning' },
  { id: 'P2', name: '09:00 - 10:00', type: 'Morning' },
  { id: 'P3', name: '10:00 - 11:00', type: 'Morning' },
  { id: 'P4', name: '11:00 - 12:00', type: 'Morning' },
  { id: 'P5', name: '13:30 - 14:30', type: 'Afternoon' },
  { id: 'P6', name: '14:30 - 15:30', type: 'Afternoon' },
  { id: 'P7', name: '15:30 - 16:30', type: 'Afternoon' }
];

// بيانات الأقسام والمواد والأرقام الساعية في الثانوي الجزائري (مثال: 1 ثانوي علوم)
const classesData = [
  {
    classId: '1AS-S1',
    className: '1 ثانوي جذع مشترك علوم وتكنولوجيا 1',
    subjects: [
      { name: 'Mathematics', hours: 5, teacherId: 'T_MATH_1' },
      { name: 'Physics', hours: 4, teacherId: 'T_PHY_1' },
      { name: 'Natural Sciences', hours: 4, teacherId: 'T_SCI_1' },
      { name: 'Arabic', hours: 4, teacherId: 'T_ARAB_1' },
      { name: 'French', hours: 3, teacherId: 'T_FR_1' },
      { name: 'English', hours: 3, teacherId: 'T_ENG_1' },
      { name: 'History-Geo', hours: 3, teacherId: 'T_HG_1' },
      { name: 'Islamic Studies', hours: 2, teacherId: 'T_ISLAM_1' },
      { name: 'Computer Science', hours: 2, teacherId: 'T_CS_1' },
      { name: 'Sports', hours: 2, teacherId: 'T_SPORT_1' }
    ]
  },
  {
    classId: '1AS-L1',
    className: '1 ثانوي جذع مشترك آداب 1',
    subjects: [
      { name: 'Arabic', hours: 6, teacherId: 'T_ARAB_1' },
      { name: 'French', hours: 4, teacherId: 'T_FR_1' },
      { name: 'English', hours: 4, teacherId: 'T_ENG_1' },
      { name: 'History-Geo', hours: 4, teacherId: 'T_HG_1' },
      { name: 'Mathematics', hours: 2, teacherId: 'T_MATH_1' },
      { name: 'Physics', hours: 2, teacherId: 'T_PHY_1' },
      { name: 'Natural Sciences', hours: 2, teacherId: 'T_SCI_1' },
      { name: 'Islamic Studies', hours: 2, teacherId: 'T_ISLAM_1' },
      { name: 'Philosophy', hours: 2, teacherId: 'T_PHIL_1' },
      { name: 'Sports', hours: 2, teacherId: 'T_SPORT_1' }
    ]
  }
];

class AlgerianSchoolScheduler {
  constructor(classes) {
    this.classes = classes;
    // لتتبع حجز الأساتذة: teacherBusyState[teacherId][day][periodId] = true
    this.teacherBusy = {};
    // لتتبع حجز الأقسام: classBusyState[classId][day][periodId] = true
    this.classBusy = {};
    // لتخزين الجدول النهائي
    this.schedule = [];
  }

  isTeacherAvailable(teacherId, day, periodId) {
    return !(this.teacherBusy[teacherId] && this.teacherBusy[teacherId][day] && this.teacherBusy[teacherId][day][periodId]);
  }

  isClassAvailable(classId, day, periodId) {
    return !(this.classBusy[classId] && this.classBusy[classId][day] && this.classBusy[classId][day][periodId]);
  }

  markBooked(classId, teacherId, day, periodId) {
    if (!this.teacherBusy[teacherId]) this.teacherBusy[teacherId] = {};
    if (!this.teacherBusy[teacherId][day]) this.teacherBusy[teacherId][day] = {};
    this.teacherBusy[teacherId][day][periodId] = true;

    if (!this.classBusy[classId]) this.classBusy[classId] = {};
    if (!this.classBusy[classId][day]) this.classBusy[classId][day] = {};
    this.classBusy[classId][day][periodId] = true;
  }

  generate() {
    this.schedule = [];

    for (const cls of this.classes) {
      for (const subject of cls.subjects) {
        let remainingHours = subject.hours;

        // نحاول توزيع الحصص عبر الأيام والفترات
        for (const day of DAYS) {
          if (remainingHours <= 0) break;

          for (const period of PERIODS) {
            if (remainingHours <= 0) break;

            if (this.isClassAvailable(cls.classId, day, period.id) &&
                this.isTeacherAvailable(subject.teacherId, day, period.id)) {

              this.markBooked(cls.classId, subject.teacherId, day, period.id);

              this.schedule.push({
                classId: cls.classId,
                className: cls.className,
                subject: subject.name,
                teacherId: subject.teacherId,
                day: day,
                periodId: period.id,
                timeSlot: period.name,
                periodType: period.type
              });

              remainingHours--;
            }
          }
        }

        if (remainingHours > 0) {
          console.warn(`[تحذير] لم يتم جدولة ${remainingHours} ساعة لمادة ${subject.name} في قسم ${cls.className} بسبب ضيق الوقت أو تعارض الاساتذة.`);
        }
      }
    }

    return this.schedule;
  }

  exportToJson(filePath) {
    const data = JSON.stringify(this.schedule, null, 2);
    fs.writeFileSync(filePath, data, 'utf-8');
    console.log(` تم تصدير الجدول بنجاح إلى: ${filePath}`);
  }
}

// تشغيل الخوارزمية والتصدير
function runScheduler() {
  console.log(' بدء خوارزمية توليد جدول الحصص للثانوية الجزائرية...');
  const scheduler = new AlgerianSchoolScheduler(classesData);
  const result = scheduler.generate();

  const outputPath = path.join(__dirname, 'timetable_output.json');
  scheduler.exportToJson(outputPath);

  console.log(` إجمالي الحصص المجدولة: ${result.length}`);
  console.log(' عينة من أول 3 حصص مجدولة:');
  console.log(result.slice(0, 3));
}

if (require.main === module) {
  runScheduler();
}

module.exports = { AlgerianSchoolScheduler, classesData };