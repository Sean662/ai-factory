# Cadence

Cadence sells video courses to Students.

## Language

### People

**Student**:
A person who buys and takes courses.
_Avoid_: Learner, user, customer

**Instructor**:
The person who creates and owns a Course.
_Avoid_: Teacher, author, creator

**Admin**:
A Cadence staff member who runs the platform.
_Avoid_: admin (when you mean a Team Manager)

**Staff**:
For a given Course, its Instructor or any Admin.

**Team Manager**:
The person who made a Team Purchase and hands out its Seats. They get Seats, not an Enrollment: to take the Course they Claim a Seat like anyone else.
_Avoid_: Team admin, team owner, admin

### Catalog

**Course**:
A set of Modules that a Student buys as one unit.
_Avoid_: Class, program

**Module**:
An ordered section of a Course that holds Lessons.
_Avoid_: Chapter, section

**Lesson**:
One unit of a Module: text, a video or both, sometimes with a Quiz.
_Avoid_: Lecture, video

**Course Status**:
Whether a Course is visible and on sale.
_States_: Draft (being written), Published (listed and on sale), Archived (no longer listed or on sale; Students already enrolled keep access).

### Learning

**Enrollment**:
A Student's access to a Course, gained by their own Purchase or by Claiming a Seat. It is not the same as a Purchase.
_Avoid_: Registration, subscription

**Progress**:
The lessons a Student completed and the time they watched in a course. It belongs to the Student and the course, not to a Purchase.
_Avoid_: Completion (when you mean both measures)

**Quiz**:
A set of questions on a Lesson that a Student passes or fails against the Quiz's own pass mark.
_Avoid_: Test, exam

### Buying

**Purchase**:
A payment for one Course: either for the buyer's own Enrollment, or a Team Purchase.
_Avoid_: Order, transaction

**PPP Price**:
A Course price lowered for the country the buyer pays from.
_Avoid_: Regional price, local price, discount

**PPP Block**:
No access to a Course's content when it was bought at a PPP Price and is used from a different country.
_Avoid_: Geo-block, country lock

**Team Purchase**:
A Purchase of several Seats in one Course, made by a Team Manager.
_Avoid_: Bulk purchase, licence

**Seat**:
One place in a Course, bought in a Team Purchase, that one Student can Claim.
_Avoid_: Coupon, licence, code

**Claim**:
To take a Seat, which gives the Student an Enrollment.
_Avoid_: Redeem

### Refunds

**Refund Request**:
A Student's ask, with a reason, to get their money back for a Purchase. An Admin decides it.
_States_: Pending (not yet decided), Approved, Declined.
_Avoid_: Reversal, Cancellation, Chargeback, Requested, Open

**Refund**:
The money returned to a Student for an Approved Refund Request.
_Avoid_: Reversal, Chargeback

**Refunded Purchase**:
A Purchase whose Refund Request was Approved.
_Avoid_: Cancelled purchase, reversed purchase
