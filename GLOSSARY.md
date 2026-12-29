# Cadence

Cadence sells video courses to Students.

## Language

### People

**Student**:
A person who buys and takes courses.
_Avoid_: Learner, user, customer

**Admin**:
A Cadence staff member who runs the platform.

### Learning

**Progress**:
The lessons a Student completed and the time they watched in a course. It belongs to the Student and the course, not to a Purchase.
_Avoid_: Completion (when you mean both measures)

### Purchases and refunds

**Purchase**:
A Student's payment for one course, which gives them access to it.
_Avoid_: Order, transaction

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
