from .schemas import TransportationProblem

EPSILON = 1e-9


""" basic_cells = [
    (0, 2),
    (1, 0),
    (2, 0),
    (2, 1),
    (2, 2)
] """

def _calculate_potentials(problem, basic_cells):
    """Calculate row and column multipliers (u and v)."""

    number_of_sources = len(problem.supply)
    number_of_destinations = len(problem.demand)

    u = [None] * number_of_sources
    v = [None] * number_of_destinations

    # Use the first row as the starting point.
    u[0] = 0.0

    changed = True

    while changed:
        changed = False

        for i, j in basic_cells:
            cost = problem.costs[i][j]

            if u[i] is not None and v[j] is None:
                v[j] = cost - u[i]
                changed = True

            elif u[i] is None and v[j] is not None:
                u[i] = cost - v[j]
                changed = True

    if any(value is None for value in u) or any(value is None for value in v):
        raise ValueError(
            "Basic cells are disconnected. "
            "A non-degenerate initial solution is required."
        )

    return u, v


def _find_closed_loop(start_i, start_j, basic_cells):
    """
    Find a closed loop for an empty cell.

    The initial basic cells must form a connected tree.
    """

    start_node = ("row", start_i)
    target_node = ("column", start_j)

    adjacency = {}

    def add_edge(first, second, cell):
        adjacency.setdefault(first, []).append((second, cell))
        adjacency.setdefault(second, []).append((first, cell))

    for i, j in basic_cells:
        add_edge(
            ("row", i),
            ("column", j),
            (i, j),
        )

    def find_path(current, target, visited):
        if current == target:
            return []

        visited.add(current)

        for neighbor, cell in adjacency.get(current, []):
            if neighbor in visited:
                continue

            path = find_path(neighbor, target, visited)

            if path is not None:
                return [cell] + path

        return None

    path = find_path(start_node, target_node, set())

    if path is None:
        raise ValueError("Could not construct a closed loop for the selected cell.")

    # The candidate cell is the starting (+) cell.
    # Reverse the tree path to close the loop.
    return [(start_i, start_j)] + list(reversed(path))


def stepping_stone(
    problem: TransportationProblem,
    initial_allocations: list[list[float]],
) -> dict:
    """
    Optimize an initial feasible transportation solution
    using the Stepping Stone Method.

    The initial solution must be balanced and non-degenerate.
    """

    if not problem.is_balanced:
        raise ValueError("Transportation problem must be balanced before solving.")

    number_of_sources = len(problem.supply)
    number_of_destinations = len(problem.demand)

    if len(initial_allocations) != number_of_sources:
        raise ValueError("Allocation rows must match the number of sources.")

    if any(len(row) != number_of_destinations for row in initial_allocations):
        raise ValueError("Allocation columns must match the number of destinations.")

    allocations = [[float(value) for value in row] for row in initial_allocations]

    if any(value < -EPSILON for row in allocations for value in row):
        raise ValueError("Allocations cannot be negative.")

        if abs(value) < EPSILON:
          value = 0.0

    # Check row and column totals.
    for i in range(number_of_sources):
        if abs(sum(allocations[i]) - problem.supply[i]) > EPSILON:
            raise ValueError(f"Allocations in source {i} do not match its supply.")

    for j in range(number_of_destinations):
        column_total = sum(allocations[i][j] for i in range(number_of_sources))

        if abs(column_total - problem.demand[j]) > EPSILON:
            raise ValueError(f"Allocations in destination {j} do not match its demand.")

    steps = []
    iteration = 1

    while True:

        # Basic cells are the cells with positive allocations.
        basic_cells = [
            (i, j)
            for i in range(number_of_sources)
            for j in range(number_of_destinations)
            if allocations[i][j] > EPSILON
        ]

        expected_basic_variables = number_of_sources + number_of_destinations - 1

        if len(basic_cells) != expected_basic_variables:
            raise ValueError(
                "Degenerate solution detected. "
                "Stepping Stone currently requires exactly "
                "m + n - 1 positive basic variables."
            )

        # Step 1: Calculate u and v.
        u, v = _calculate_potentials(problem, basic_cells)

        # Step 2: Calculate improvement indices.
        improvement_indices = []

        for i in range(number_of_sources):
            for j in range(number_of_destinations):

                if (i, j) in basic_cells:
                    continue

                delta = problem.costs[i][j] - (u[i] + v[j])

                improvement_indices.append(
                    {
                        "source": i,
                        "destination": j,
                        "improvement_index": delta,
                    }
                )

        # Step 3: Check optimality.
        negative_indices = [
            item for item in improvement_indices if item["improvement_index"] < -EPSILON
        ]

        if not negative_indices:
            break

        # Select the most negative improvement index.
        selected = min(
            negative_indices,
            key=lambda item: (
                item["improvement_index"],
                item["source"],
                item["destination"],
            ),
        )

        start_i = selected["source"]
        start_j = selected["destination"]

        # Step 4: Construct the closed loop.
        loop = _find_closed_loop(
            start_i,
            start_j,
            basic_cells,
        )

        # Step 5: Assign alternating signs.
        signed_loop = []

        for index, (i, j) in enumerate(loop):
            signed_loop.append(
                {
                    "source": i,
                    "destination": j,
                    "sign": "+" if index % 2 == 0 else "-",
                    "allocation": allocations[i][j],
                }
            )

        # Step 6: Find theta using negative cells only.
        negative_cells = [(i, j) for index, (i, j) in enumerate(loop) if index % 2 == 1]

        theta = min(allocations[i][j] for i, j in negative_cells)

        # Step 7: Redistribute allocations.
        for index, (i, j) in enumerate(loop):

            if index % 2 == 0:
                allocations[i][j] += theta

            else:
                allocations[i][j] -= theta

                if abs(allocations[i][j]) < EPSILON:
                    allocations[i][j] = 0.0

        # Check whether the new solution became degenerate.
        new_basic_count = sum(
            1 for row in allocations for value in row if value > EPSILON
        )

        if new_basic_count != expected_basic_variables:
            raise ValueError(
                "Degeneracy occurred after redistribution. "
                "Degeneracy handling is not implemented yet."
            )

        total_cost = sum(
            allocations[i][j] * problem.costs[i][j]
            for i in range(number_of_sources)
            for j in range(number_of_destinations)
        )

        steps.append(
            {
                "iteration": iteration,
                "u": u,
                "v": v,
                "improvement_indices": improvement_indices,
                "selected_cell": {
                    "source": start_i,
                    "destination": start_j,
                    "improvement_index": selected["improvement_index"],
                },
                "closed_loop": signed_loop,
                "theta": theta,
                "allocations_after": [row.copy() for row in allocations],
                "total_cost_after": total_cost,
            }
        )

        iteration += 1

    # Final solution.
    total_cost = sum(
        allocations[i][j] * problem.costs[i][j]
        for i in range(number_of_sources)
        for j in range(number_of_destinations)
    )

    return {
        "allocations": allocations,
        "total_cost": total_cost,
        "number_of_basic_variables": expected_basic_variables,
        "is_optimal": True,
        "iterations": len(steps),
        "steps": steps,
    }
