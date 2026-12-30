# Cadence

Cadence sells video courses to Students.

## Language

### People

**Student**:
A person who buys and takes courses.
_Avoid_: Learner, user

**Instructor**:
The person who creates and owns a Course.

**Admin**:
A Cadence staff member who runs the platform.
_Avoid_: admin (when you mean a Team Manager)

**Staff**:
For a given Course, its Instructor or any Admin.

**Team Manager**:
The person who made a Team Purchase and hands out its Seats.
_Avoid_: Team admin

### Catalog

**Course Status**:
Whether a Course is visible and on sale.
_States_: Draft (being written), Published (listed and on sale), Archived (no longer listed or on sale).

### Learning

**Enrollment**:
A Student's access to a Course, gained by their own Purchase or by Claiming a Seat. It is not the same as a Purchase.

**Progress**:
The lessons a Student completed and the time they watched in a Course. It belongs to the Student and the Course, not to a Purchase.
_Avoid_: Completion (when you mean both measures)

### Buying

**Purchase**:
A payment for one Course: either for the buyer's own Enrollment, or a Team Purchase.

**PPP Price**:
A Course price lowered for the country the buyer pays from.

**PPP Block**:
No access to a Course's content when it was bought at a PPP Price and is used from a different country.

**Team Purchase**:
A Purchase of several Seats in one Course, made by a Team Manager.
_Avoid_: Licence

**Seat**:
One place in a Course, bought in a Team Purchase, that one Student can Claim.
_Avoid_: Coupon, licence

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
