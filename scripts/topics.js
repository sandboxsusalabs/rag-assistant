// "Title|text" per line: 100 software engineering topics
export const TOPICS = `SOLID Principles|Five object-oriented design principles: single responsibility, open/closed, Liskov substitution, interface segregation and dependency inversion. They keep code easy to maintain, extend and test.
DRY Principle|Don't Repeat Yourself means every piece of knowledge should have one authoritative place in the codebase. Duplication causes inconsistent fixes and bugs.
KISS Principle|Keep It Simple, Stupid: prefer the simplest design that works. Simple code is easier to read, debug and change.
YAGNI|You Aren't Gonna Need It warns against building features before they are required. It reduces wasted effort and complexity.
Singleton Pattern|A creational pattern that ensures a class has only one instance and provides a global access point. Overuse makes testing harder because of hidden shared state.
Factory Pattern|A creational pattern that creates objects through a method instead of calling constructors directly. It hides which concrete class is created.
Observer Pattern|A behavioral pattern where subjects notify subscribed observers about state changes. It is the basis of event systems and reactive programming.
Strategy Pattern|A behavioral pattern that lets you swap algorithms at runtime by putting each one behind a common interface, such as different payment or sorting methods.
Decorator Pattern|A structural pattern that adds behavior to an object dynamically by wrapping it, without changing its class. Middleware chains work similarly.
Dependency Injection|Objects receive their dependencies from outside instead of creating them. This loosens coupling and makes unit testing with mocks easy.
MVC Architecture|Model-View-Controller separates data (model), user interface (view) and input handling (controller). Frameworks like Rails, Django and Spring MVC use it.
Microservices|An architecture that splits an application into small independently deployable services that communicate over APIs. It improves scalability but adds network and operational complexity.
Monolithic Architecture|An application built and deployed as a single unit. It is simple to develop and deploy early on, but gets harder to scale and change as it grows.
Event-Driven Architecture|Components communicate by producing and consuming events through a broker such as Kafka. It decouples services and supports asynchronous processing.
Clean Architecture|Organizes code in layers where business rules sit at the center and frameworks, databases and UI sit outside. Dependencies point inward only.
Domain-Driven Design|An approach that models software around the business domain using a shared ubiquitous language, bounded contexts, entities and aggregates.
REST API|An API style using HTTP methods like GET, POST, PUT and DELETE on resource URLs. REST is stateless and commonly returns JSON.
GraphQL|A query language for APIs where clients request exactly the fields they need from a single endpoint, avoiding over-fetching and under-fetching.
gRPC|A high-performance RPC framework using HTTP/2 and Protocol Buffers. It supports streaming and is popular for internal service-to-service calls.
WebSockets|A protocol that keeps a persistent two-way connection between client and server. It is used for chat, live dashboards and multiplayer games.
API Versioning|Managing breaking changes by exposing versions such as /v1 and /v2 or through headers, so existing clients keep working while new ones adopt changes.
Rate Limiting|Restricting how many requests a client can make in a time window to protect services from abuse. Common algorithms are token bucket and sliding window.
Caching|Storing frequently used data in fast storage such as memory or Redis to reduce latency and load. The hard part is cache invalidation.
Load Balancing|Distributing incoming traffic across multiple servers to improve availability and throughput. Common strategies are round robin and least connections.
CDN|A Content Delivery Network serves static assets from servers near the user, reducing latency and origin load.
Database Indexing|An index is a data structure, usually a B-tree, that speeds up reads on a column at the cost of slower writes and extra storage.
SQL vs NoSQL|SQL databases offer structured schemas and strong transactions. NoSQL databases such as MongoDB trade strict structure for flexible schemas and horizontal scaling.
ACID Transactions|Atomicity, Consistency, Isolation and Durability are the guarantees that make database transactions reliable even during failures.
CAP Theorem|A distributed system can guarantee only two of three properties during a network partition: consistency, availability and partition tolerance.
Database Normalization|Organizing tables to reduce redundancy and improve integrity through normal forms such as 1NF, 2NF and 3NF. Denormalization is sometimes used for speed.
Sharding|Splitting a large database horizontally across multiple machines by a shard key. It increases capacity but complicates queries and rebalancing.
Replication|Copying data to several database nodes for availability and read scaling. Leader-follower setups send writes to the leader and reads to followers.
N+1 Query Problem|An ORM issue where one query loads a list and then one extra query runs per item. Fix it with joins, eager loading or batching.
Message Queues|Systems like RabbitMQ and SQS let services exchange messages asynchronously, smoothing traffic spikes and decoupling producers from consumers.
Unit Testing|Testing the smallest pieces of code in isolation. Good unit tests are fast, deterministic and focused on one behavior.
Integration Testing|Verifying that modules, databases and services work correctly together. They are slower than unit tests but catch interface problems.
End-to-End Testing|Simulating real user flows through the whole application using tools such as Cypress or Playwright. They are valuable but slow and sometimes flaky.
Test Pyramid|A guideline recommending many unit tests, fewer integration tests and very few end-to-end tests for fast and reliable feedback.
Test-Driven Development|A cycle of writing a failing test, making it pass with minimal code, then refactoring. It improves design and gives a safety net.
Mocking and Stubbing|Test doubles replace real dependencies such as APIs or databases so tests stay isolated and fast.
Code Coverage|A metric showing the percentage of code executed by tests. High coverage does not guarantee good tests, but low coverage reveals risk.
Code Review|Teammates examine changes before merging to catch bugs, share knowledge and keep standards. Small pull requests get better reviews.
Refactoring|Improving code structure without changing behavior. Tests should protect the code while you extract functions, rename and remove duplication.
Technical Debt|The future cost created by choosing quick solutions now. Like financial debt, it should be tracked and paid down deliberately.
Code Smells|Surface signs of deeper design problems, such as long methods, large classes, duplicated code and excessive parameters.
Git Basics|Git is a distributed version control system. Core commands include clone, add, commit, branch, merge, pull and push.
Git Branching Strategies|Teams use Git Flow, GitHub Flow or trunk-based development to organize work. Trunk-based development favors short-lived branches and frequent merging.
Merge vs Rebase|Merge keeps history and adds a merge commit. Rebase rewrites commits onto another branch for a linear history; never rebase shared branches.
Semantic Versioning|Versions use MAJOR.MINOR.PATCH. Increment major for breaking changes, minor for new compatible features and patch for bug fixes.
Continuous Integration|Developers merge changes frequently and every merge triggers automated builds and tests, so integration problems are found early.
Continuous Delivery|Every change that passes the pipeline is ready to release. Continuous deployment goes further by releasing automatically to production.
CI/CD Pipeline|An automated workflow with stages such as build, test, security scan and deploy, implemented with tools like GitHub Actions and Jenkins.
Docker Containers|Containers package an application with its dependencies so it runs the same everywhere. Images are built from Dockerfiles and run as containers.
Kubernetes|An orchestration platform that schedules containers, scales them, restarts failures and manages networking using pods, deployments and services.
Infrastructure as Code|Defining servers and networks in versioned files with tools like Terraform, which makes environments repeatable and reviewable.
Blue-Green Deployment|Two identical production environments run side by side; traffic switches to the new one after verification, giving instant rollback.
Canary Releases|A new version is first released to a small percentage of users. If metrics stay healthy, the rollout expands gradually.
Feature Flags|Switches that turn features on or off at runtime without redeploying. They enable gradual rollouts, A/B tests and quick kill switches.
Monitoring and Observability|Observability relies on logs, metrics and traces to understand system behavior. Tools include Prometheus, Grafana and OpenTelemetry.
Logging Best Practices|Use structured logs with levels, timestamps and correlation IDs, and never log passwords or personal data.
SLI, SLO and SLA|An SLI measures service behavior, an SLO is the internal target for it, and an SLA is the contractual promise to customers.
Incident Management|A process for detecting, responding to and learning from outages, including on-call rotations, runbooks and blameless postmortems.
Site Reliability Engineering|A discipline from Google that applies software engineering to operations, using error budgets to balance reliability and feature speed.
Authentication vs Authorization|Authentication verifies who you are; authorization decides what you are allowed to do. They are separate concerns.
JWT|JSON Web Tokens are signed tokens carrying claims, used for stateless authentication. Keep them short-lived and store them securely.
OAuth 2.0|An authorization framework that lets an app access resources on a user's behalf using access tokens without sharing the password.
OWASP Top 10|A list of the most critical web application security risks, including injection, broken access control and cryptographic failures.
SQL Injection|An attack where malicious input changes a database query. Prevent it with parameterized queries and input validation.
Cross-Site Scripting|XSS injects malicious scripts into pages viewed by others. Prevent it by escaping output and using a Content Security Policy.
CSRF|Cross-Site Request Forgery tricks a logged-in user's browser into sending unwanted requests. Defend with anti-CSRF tokens and SameSite cookies.
Password Hashing|Store passwords using slow salted hashes such as bcrypt, scrypt or Argon2, never plain text or fast hashes like MD5.
HTTPS and TLS|TLS encrypts traffic between client and server and verifies the server identity with certificates, protecting against eavesdropping and tampering.
Secrets Management|Keep API keys and credentials out of source code. Use environment variables or vaults and rotate secrets regularly.
Agile Methodology|An iterative approach that delivers software in small increments, welcomes changing requirements and relies on close collaboration and feedback.
Scrum Framework|Scrum organizes work in fixed sprints with roles of product owner, scrum master and developers, and events such as planning, daily stand-up, review and retrospective.
Kanban|A visual workflow method with columns and work-in-progress limits that helps teams spot bottlenecks and deliver continuously.
User Stories|Short requirements written as: As a user, I want a goal so that I get a benefit. They are paired with acceptance criteria.
Definition of Done|A shared checklist, such as code reviewed, tested and documented, that a work item must satisfy before it counts as complete.
Software Estimation|Teams estimate effort with story points, t-shirt sizes or planning poker. Estimates are uncertain, so reviewing velocity matters more than precision.
Requirements Engineering|Gathering, analyzing and documenting what a system must do, including functional and non-functional requirements like performance and security.
UML Diagrams|The Unified Modeling Language provides class, sequence, use case and activity diagrams for communicating software design.
Big O Notation|Describes how runtime or memory grows with input size, for example O(1), O(log n), O(n) and O(n^2). It helps compare algorithms.
Data Structures|Arrays, linked lists, stacks, queues, hash maps, trees and graphs each trade off access, insertion and search costs.
Sorting Algorithms|Merge sort and quicksort run in O(n log n) on average, while bubble and insertion sort are O(n^2). Choice depends on data size and stability needs.
Recursion|A function calling itself on smaller inputs until it reaches a base case. Deep recursion can overflow the stack, so iteration or memoization may help.
Dynamic Programming|Solving problems by breaking them into overlapping subproblems and storing results to avoid recomputation, as in Fibonacci and knapsack.
Concurrency vs Parallelism|Concurrency is managing many tasks at once; parallelism is running tasks simultaneously on multiple cores.
Race Conditions and Deadlocks|A race condition occurs when results depend on timing of threads. A deadlock occurs when threads wait on each other forever. Locks and ordering reduce both.
Asynchronous Programming|Non-blocking code using callbacks, promises or async/await lets a program handle I/O without waiting, as in Node.js.
Functional Programming|A style built on pure functions, immutability and higher-order functions, which reduces side effects and makes code easier to reason about.
Object-Oriented Programming|Organizes code into objects using encapsulation, inheritance, polymorphism and abstraction.
Design by Contract|Defining preconditions, postconditions and invariants for functions so behavior is explicit and violations are caught early.
Error Handling|Handle failures with exceptions or result types, fail fast, give useful messages and never silently swallow errors.
API Documentation|Use OpenAPI or Swagger specs to document endpoints, parameters and responses so consumers can integrate quickly.
Performance Optimization|Measure first with profilers, then fix the biggest bottleneck. Common wins are caching, indexing, batching and reducing network calls.
Web Accessibility|Building software usable by everyone through semantic HTML, keyboard support, color contrast and ARIA labels, guided by WCAG.
Progressive Web Apps|Web apps that work offline, install on devices and send notifications using service workers and a web manifest.
Cloud Computing Models|IaaS gives virtual machines, PaaS gives a managed platform and SaaS gives finished software. Serverless runs functions without managing servers.
Serverless Computing|Functions such as AWS Lambda run on demand and scale automatically, billing only for execution time, but suffer cold starts and vendor lock-in.
Retrieval-Augmented Generation|RAG retrieves relevant documents using vector embeddings and gives them to an LLM as context, producing grounded answers with fewer hallucinations.`
  .split('\n').map(l => l.split('|'));
