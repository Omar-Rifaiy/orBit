from .schemas import TransportationProblem


def minimum_cost_method(problem: TransportationProblem) -> dict:
    """
    Find an initial basic feasible solution using
    the Minimum Cost Method.

    The input problem must be balanced.
    """

    if not problem.is_balanced:
        raise ValueError("Transportation problem must be balanced before solving.")

    costs = problem.costs
    supply = problem.supply.copy()
    demand = problem.demand.copy()

    number_of_sources = len(supply)
    number_of_destinations = len(demand)

    allocations = [
        [0.0 for _ in range(number_of_destinations)] for _ in range(number_of_sources)
    ]

    basic_variables = []
    steps = []

    step_number = 1

    while any(value > 0 for value in supply) and any(value > 0 for value in demand):
        # Find the cell with the minimum available cost.
        i, j = min(
            (
                (i, j)
                for i in range(number_of_sources)
                for j in range(number_of_destinations)
                if supply[i] > 0 and demand[j] > 0
            ),
            key=lambda cell: (
                costs[cell[0]][cell[1]],
                cell[0],
                cell[1],
            ),
        )

        quantity = min(supply[i], demand[j])

        allocations[i][j] = quantity

        basic_variables.append(
            {
                "source": i,
                "destination": j,
                "quantity": quantity,
            }
        )

        supply[i] -= quantity
        demand[j] -= quantity

        steps.append(
            {
                "step": step_number,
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
