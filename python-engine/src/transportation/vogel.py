from .schemas import TransportationProblem


def vogel_approximation(
    problem: TransportationProblem,
) -> dict:
    """
    Find an initial basic feasible solution using
    Vogel's Approximation Method (VAM).

    The input problem must be balanced.
    """

    if not problem.is_balanced:
        raise ValueError("Transportation problem must be balanced before solving.")

    costs = problem.costs
    supply = problem.supply.copy()
    demand = problem.demand.copy()

    number_of_sources = len(supply)
    number_of_destinations = len(demand)

    # Initialize the allocation matrix with zeros.
    allocations = [
        [0.0 for _ in range(number_of_destinations)] for _ in range(number_of_sources)
    ]

    # Track active rows and columns.
    active_rows = [value > 0 for value in supply]
    active_columns = [value > 0 for value in demand]

    basic_variables = []
    steps = []
    step_number = 1

    while any(active_rows) and any(active_columns):

        candidates = []

        row_penalties = []
        column_penalties = []

        # Calculate penalties for active rows.
        for i in range(number_of_sources):
            if not active_rows[i]:
                continue

            active_costs = [
                costs[i][j] for j in range(number_of_destinations) if active_columns[j]
            ]

            sorted_costs = sorted(active_costs)

            penalty = (
                sorted_costs[1] - sorted_costs[0]
                if len(sorted_costs) >= 2
                else sorted_costs[0]
            )

            row_penalties.append(
                {
                    "source": i,
                    "penalty": penalty,
                }
            )

            candidates.append(
                {
                    "type": "row",
                    "index": i,
                    "penalty": penalty,
                    "minimum_cost": sorted_costs[0],
                }
            )

        # Calculate penalties for active columns.
        for j in range(number_of_destinations):
            if not active_columns[j]:
                continue

            active_costs = [
                costs[i][j] for i in range(number_of_sources) if active_rows[i]
            ]

            sorted_costs = sorted(active_costs)

            penalty = (
                sorted_costs[1] - sorted_costs[0]
                if len(sorted_costs) >= 2
                else sorted_costs[0]
            )

            column_penalties.append(
                {
                    "destination": j,
                    "penalty": penalty,
                }
            )

            candidates.append(
                {
                    "type": "column",
                    "index": j,
                    "penalty": penalty,
                    "minimum_cost": sorted_costs[0],
                }
            )

        # Select the highest penalty.
        # In case of a tie, prefer the line with the lower
        # minimum cost. If still tied, prefer the row.
        selected = max(
            candidates,
            key=lambda candidate: (
                candidate["penalty"],
                -candidate["minimum_cost"],
                candidate["type"] == "row",
                -candidate["index"],
            ),
        )

        # Find the minimum-cost cell in the selected row or column.
        if selected["type"] == "row":
            i = selected["index"]

            j = min(
                (j for j in range(number_of_destinations) if active_columns[j]),
                key=lambda j: (costs[i][j], j),
            )

        else:
            j = selected["index"]

            i = min(
                (i for i in range(number_of_sources) if active_rows[i]),
                key=lambda i: (costs[i][j], i),
            )

        # Allocate the maximum possible quantity.
        quantity = min(supply[i], demand[j])

        allocations[i][j] += quantity
        

        if quantity > 0:
            basic_variables.append(
                {
                    "source": i,
                    "destination": j,
                    "quantity": quantity,
                }
            )

        # Update remaining supply and demand.
        supply[i] -= quantity
        demand[j] -= quantity

        supply_exhausted = supply[i] == 0
        demand_exhausted = demand[j] == 0

        # Close exhausted rows and columns.
        if supply_exhausted:
            active_rows[i] = False

        if demand_exhausted:
            active_columns[j] = False

        # Save the current iteration.
        steps.append(
            {
                "step": step_number,
                "row_penalties": row_penalties,
                "column_penalties": column_penalties,
                "selected_line": {
                    "type": selected["type"],
                    "index": selected["index"],
                    "penalty": selected["penalty"],
                },
                "selected_cell": {
                    "source": i,
                    "destination": j,
                    "unit_cost": costs[i][j],
                },
                "allocated_quantity": quantity,
                "remaining_supply": supply.copy(),
                "remaining_demand": demand.copy(),
            }
        )

        step_number += 1

    # Calculate the total transportation cost.
    total_cost = sum(
        allocations[i][j] * costs[i][j]
        for i in range(number_of_sources)
        for j in range(number_of_destinations)
    )

    expected_basic_variables = number_of_sources + number_of_destinations - 1

    return {
        "allocations": allocations,
        "total_cost": total_cost,
        "basic_variables": basic_variables,
        "number_of_basic_variables": len(basic_variables),
        "expected_basic_variables": expected_basic_variables,
        "is_degenerate": (len(basic_variables) < expected_basic_variables),
        "steps": steps,
    }
